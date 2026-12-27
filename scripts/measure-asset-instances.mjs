import { pathToFileURL } from 'node:url';
import { createLevel } from '../src/world/world.js';
import { outerScenerySites } from '../src/world/outer-landscape.js';
import { generateBushClusters, hasRootHedge } from '../src/rendering/environment/vegetation.js';
import { wildlifePopulation } from '../src/rendering/environment/wildlife.js';
import { PASTURE, roughPastureEnabled } from '../src/world/pasture.js';
import meadow from '../src/assets/environment/meadow.json' with { type: 'json' };
import { createTreeWood } from '../src/rendering/environment/tree-geometry.js';
import scenery from '../src/assets/environment/scenery.json' with { type: 'json' };
import { SphereGeometry } from 'three';
import presentation from '../src/config/presentation.json' with { type: 'json' };

// Campaign seeds, public levels 1–100. Upper bounds are labelled separately
// where renderer-local random streams prevent measuring accepted placements.
export const maxima = {};
for (let index = 0; index < 100; index++) {
  const level = createLevel(index);
  const outer = outerScenerySites(level);
  const count = (kind) => outer.filter((site) => site.kind === kind).length;
  const trees = level.obstacles.filter((o) => o.kind !== 'rock');
  const rootHedges = trees.filter((o) => hasRootHedge(level, o)).length * 4;
  const fieldHedges =
    level.target.type === 'field'
      ? level.fenceSegments
          .filter((s) => s.kind === 'target' && s.material !== 'stone')
          .reduce(
            (n, { a, b }) => n + Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / meadow.destination.field.hedgeSpacing),
            0,
          )
      : 0;
  const fauna = wildlifePopulation(level);
  const area = (level.bounds.maxX - level.bounds.minX) * (level.bounds.maxZ - level.bounds.minZ);
  const reeds = level.rivers.reduce(
    (sum, river) =>
      sum +
      Math.min(
        36,
        Math.ceil(
          river.points
            .slice(1)
            .reduce((n, p, i) => n + Math.hypot(p.x - river.points[i].x, p.z - river.points[i].z), 0) / 6,
        ),
      ),
    0,
  );
  const counts = {
    tree: trees.length + count('tree'),
    bush: rootHedges + fieldHedges + count('bush') + generateBushClusters(level).length,
    rock: level.obstacles.filter((o) => o.kind === 'rock').length + count('rock'),
    butterfly: fauna.butterfly,
    wildlife: fauna.bird + fauna.rabbit + fauna.squirrel,
    sheep: level.animals.filter((a) => a.type === 'sheep').length,
    cow: level.animals.filter((a) => a.type === 'cow').length,
    // Scenery is one flower patch or structural assembly, not each component mesh.
    sceneryUpperBound:
      Math.min(190, Math.ceil(area / 130)) +
      count('flower') +
      level.fenceSegments.length +
      level.gates.length +
      level.rivers.reduce((n, r) => n + r.bridges.length, 0) +
      1,
    vegetationUpperBound:
      Math.min(650, Math.ceil(area / 35)) +
      count('grass') +
      (roughPastureEnabled(level) ? Math.ceil(count('grass') / 3) : 0) +
      (roughPastureEnabled(level) ? PASTURE.roughClumps : 0) +
      2 * reeds +
      level.rivers.length * presentation.waterVegetation.maximumClumps.value,
    rootHedges,
    fieldHedges,
    outerBush: count('bush'),
    clusterBush: generateBushClusters(level).length,
  };
  for (const [key, value] of Object.entries(counts))
    if (!maxima[key] || value > maxima[key].count) maxima[key] = { count: value, level: index + 1 };
}
const treeTriangles = [];
for (let tier = 0; tier < 3; tier++) {
  const wood = createTreeWood(0);
  const crown = new SphereGeometry(1, scenery.tree.detail, Math.max(3, Math.round(scenery.tree.detail * 0.6)));
  const mark = new SphereGeometry(...scenery.tree.markGeometry);
  const triangles =
    wood.index.count / 3 +
    scenery.tree.crownCount[tier] * (crown.index.count / 3 + (scenery.tree.marksPerCrown * mark.index.count) / 3);
  treeTriangles.push(triangles);
}
export const measuredInstanceCounts = Object.fromEntries(
  ['tree', 'bush', 'rock', 'butterfly', 'wildlife', 'sheep', 'cow', 'scenery', 'vegetation'].map((family) => [
    family,
    maxima[family === 'scenery' || family === 'vegetation' ? family + 'UpperBound' : family].count,
  ]),
);
measuredInstanceCounts.dog = 3; // Runtime active-dog allowance, not a placement measurement.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify({ maxima, treeTriangles }, null, 2));

import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

// The Markdown pages published to Confluence, in the order they appear under the parent page.
// Titles are the Confluence page titles; changing one creates a new page on the next publish.
export const pages = [
  ['docs/README.md', 'Flock docs: Start here'],
  ['docs/REQUIREMENTS.md', 'Flock docs: Requirements'],
  ['docs/ARCHITECTURE.md', 'Flock docs: Architecture'],
  ['docs/ASSETS.md', 'Flock docs: 3D asset pipeline'],
  ['docs/systems/GAMEPLAY.md', 'Flock docs: Gameplay & progression'],
  ['docs/systems/WORLD.md', 'Flock docs: World & navigation'],
  ['docs/systems/PRESENTATION.md', 'Flock docs: Rendering, nature & audio'],
  ['docs/DEVELOPMENT.md', 'Flock docs: Development & release'],
  ['docs/validation/P0-P1.md', 'Flock docs: P0 / P1 validation'],
  ['docs/ISSUES.md', 'Flock docs: Issue tracker (frozen)'],
  ['docs/ISSUES_CLOSED.md', 'Flock docs: Closed issues (frozen)'],
  ['docs/QUALITY.md', 'Flock docs: Quality record (frozen)'],
  ['docs/REVIEW.md', 'Flock docs: Documentation reviews (frozen)'],
  ['README.md', 'Flock docs: Project README'],
].map(([source, title]) => ({ source, title }));

export const parentTitle = 'Flock documentation';

// The heading IDs that GitHub-style anchors in the Markdown point at.
const plain = (s) =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&[^;]+;/g, '')
    .replace(/[*`_]/g, '');
export const slug = (s) =>
  plain(s)
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s/g, '-');

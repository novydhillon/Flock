import test from 'node:test';
import assert from 'node:assert/strict';
import { float } from 'three/tsl';
import { smoothVisibility } from '../src/rendering/tsl/flock-node-materials.js';

const OPERATORS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b };
const METHODS = { fract: (a) => a - Math.floor(a), oneMinus: (a) => 1 - a };

/** Works out a scalar node graph on the CPU, so the real filter is measured instead of a copy of it. */
function evaluate(node) {
  if (node.isConstNode) return node.value;
  if (node.isOperatorNode) return OPERATORS[node.op](evaluate(node.aNode), evaluate(node.bNode));
  if (node.isMathNode) return METHODS[node.method](evaluate(node.aNode));
  if (node.node) return evaluate(node.node);
  throw new Error(`Unexpected node ${node.type}`);
}

/** The filtered visibility at (x, y), in texels, of a map whose texel (column, row) is lit where `lit` says so. */
const sample = (lit, x, y) =>
  evaluate(
    smoothVisibility({ x: float(x), y: float(y) }, (dx, dy) =>
      float(lit(Math.floor(x) + dx, Math.floor(y) + dy) ? 1 : 0),
    ),
  );

test('fully lit ground stays fully lit and full shadow stays fully dark, wherever the sample falls', () => {
  for (const [x, y] of [
    [10, 10],
    [10.25, 10.8],
    [10.999, 10.001],
  ]) {
    assert.ok(Math.abs(sample(() => true, x, y) - 1) < 1e-9);
    assert.equal(
      sample(() => false, x, y),
      0,
    );
  }
});

test('a shadow edge fades steadily, with no step where one map texel meets the next', () => {
  const step = 0.02;
  for (const [name, lit] of [
    ['straight', (column) => column >= 10],
    ['diagonal', (column, row) => column + row >= 20],
  ]) {
    let previous = sample(lit, 8, 10.3),
      partial = 0;
    assert.equal(previous, 0, `${name}: starts in shadow`);
    for (let x = 8 + step; x <= 12.5; x += step) {
      const value = sample(lit, x, 10.3);
      assert.ok(value >= previous - 1e-9, `${name}: only gets brighter, at ${x}`);
      // Nine equal samples would jump by a third or more at a texel edge.
      assert.ok(value - previous < 0.03, `${name}: jumps from ${previous} to ${value} at ${x}`);
      if (value > 0.01 && value < 0.99) partial++;
      previous = value;
    }
    assert.ok(Math.abs(previous - 1) < 1e-9, `${name}: ends in the light`);
    assert.ok(partial * step > 1, `${name}: the fade is wider than one texel`);
  }
});

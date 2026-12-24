import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { root, pages } from './pages.mjs';
const read = (path) => readFileSync(resolve(root, path), 'utf8');
test('all published diagram sources parse with the pinned Mermaid version', async () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const previousWindow = globalThis.window,
    previousDocument = globalThis.document;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  try {
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
    let diagrams = 0;
    for (const page of pages)
      for (const match of read(page.source).matchAll(/```mermaid\r?\n([\s\S]*?)```/g)) {
        await mermaid.parse(match[1]);
        diagrams++;
      }
    assert.ok(diagrams >= 9);
    console.log(`Parsed ${diagrams} real Mermaid sources; no SVG layout claim.`);
  } finally {
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    dom.window.close();
  }
});

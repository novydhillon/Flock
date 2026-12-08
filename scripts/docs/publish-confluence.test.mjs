import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildPages, toStorage } from './publish-confluence.mjs';
import { pages } from './pages.mjs';

const options = {
  source: 'docs/ARCHITECTURE.md',
  ref: 'dev',
  titleFor: (path) => ({ 'docs/REQUIREMENTS.md': 'Flock docs: Requirements' })[path],
};
// Storage format must parse as XML once the ac:/ri: namespaces are declared.
function parseStorage(storage) {
  const xml = `<root xmlns:ac="urn:ac" xmlns:ri="urn:ri">${storage}</root>`;
  const document = new JSDOM(xml, { contentType: 'application/xml' }).window.document;
  assert.equal(document.querySelector('parsererror'), null, 'storage is not well-formed XML');
  return document;
}

test('links to published pages become Confluence page links and other paths link to GitHub', () => {
  const storage = toStorage(
    'See [the requirements](REQUIREMENTS.md#f-001) and [the source](../src/world/world.js).',
    options,
  );
  assert.match(storage, /<ri:page ri:content-title="Flock docs: Requirements" \/>/);
  assert.match(storage, /<!\[CDATA\[the requirements\]\]>/);
  assert.match(storage, /href="https:\/\/github\.com\/novydhillon\/Flock\/blob\/dev\/src\/world\/world\.js"/);
  parseStorage(storage);
});

test('code blocks become code macros and Mermaid keeps its source', () => {
  const storage = toStorage('```sh\nnpm ci\n```\n\n```mermaid\ngraph TD; A-->B\n```\n', options);
  assert.match(storage, /<ac:parameter ac:name="language">bash<\/ac:parameter>/);
  assert.match(storage, /Mermaid diagram source/);
  assert.match(storage, /<!\[CDATA\[graph TD; A-->B/);
  parseStorage(storage);
});

test('raw HTML, CDATA terminators and void elements cannot break the XML', () => {
  const storage = toStorage('<div>raw & <b>bold</b></div>\n\nline  \nbreak\n\n---\n\n```\na ]]> b\n```\n', options);
  assert.doesNotMatch(storage, /<div>/);
  assert.match(storage, /<br \/>/);
  assert.match(storage, /<hr \/>/);
  const document = parseStorage(storage);
  assert.match(document.documentElement.textContent, /a \]\]> b/);
});

test('an empty page converts to an empty body', () => {
  assert.equal(toStorage('', options), '');
});

test('every published page converts to well-formed storage with a source banner', () => {
  const built = buildPages({ ref: 'dev', sha: '0123456789abcdef0123' });
  assert.equal(built.length, pages.length);
  assert.equal(new Set(built.map((p) => p.title)).size, pages.length);
  for (const page of built) {
    assert.match(page.storage, /The Markdown in the repository is the source/);
    parseStorage(page.storage);
  }
});

test('the content hash ignores the commit SHA so unchanged pages are skipped', () => {
  const [first] = buildPages({ ref: 'dev', sha: '0123456789abcdef0123' });
  const [second] = buildPages({ ref: 'dev', sha: 'fedcba98765432100000' });
  assert.equal(first.hash, second.hash);
});

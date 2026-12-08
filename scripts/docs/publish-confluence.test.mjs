import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildPages, confluenceClient, parseArgs, publishGuard, toStorage, upsert } from './publish-confluence.mjs';
import { pages } from './pages.mjs';

const published = new Map([
  ['docs/ARCHITECTURE.md', { title: 'Flock docs: Architecture', anchors: new Map([['layers', 'Layers']]) }],
  ['docs/REQUIREMENTS.md', { title: 'Flock docs: Requirements', anchors: new Map([['f-001', 'F-001 Herding']]) }],
]);
const options = { source: 'docs/ARCHITECTURE.md', ref: 'dev', published };
// Storage format must parse as XML once the ac:/ri: namespaces are declared.
function parseStorage(storage) {
  const xml = `<root xmlns:ac="urn:ac" xmlns:ri="urn:ri">${storage}</root>`;
  const document = new JSDOM(xml, { contentType: 'application/xml' }).window.document;
  assert.equal(document.querySelector('parsererror'), null, 'storage is not well-formed XML');
  return document;
}

test('links to published pages become Confluence links with heading anchors; other paths link to GitHub', () => {
  const storage = toStorage(
    'See [F-001](REQUIREMENTS.md#f-001), [layers](#layers), [nowhere](#missing) and [the source](../src/world/world.js).',
    options,
  );
  assert.match(storage, /<ac:link ac:anchor="F-001 Herding"><ri:page ri:content-title="Flock docs: Requirements" \/>/);
  assert.match(storage, /<ac:link ac:anchor="Layers"><ac:plain-text-link-body><!\[CDATA\[layers\]\]>/);
  assert.match(storage, /<ac:link><ac:plain-text-link-body><!\[CDATA\[nowhere\]\]>/);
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

test('images, task lists and tables convert to valid storage', () => {
  const storage = toStorage(
    '![map](../art/map.png)\n\n- [x] done\n- [ ] open\n\n| A | B |\n| :- | -: |\n| 1 | 2 |\n',
    options,
  );
  assert.match(storage, /<ri:url ri:value="https:\/\/github\.com\/novydhillon\/Flock\/raw\/dev\/art\/map\.png" \/>/);
  assert.match(storage, /☑ /);
  assert.match(storage, /☐ /);
  assert.doesNotMatch(storage, /<input/);
  assert.match(storage, /<table>/);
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

// A scripted Confluence: each call returns the next queued result and is recorded.
function fakeConfluence(...responses) {
  const calls = [];
  const request = async (method, path, body) => {
    calls.push({ method, path, body });
    return responses.shift();
  };
  return { calls, request };
}
const page = { title: 'Flock docs: Architecture', storage: '<p>x</p>', hash: 'abc', ancestorId: '42' };

test('upsert creates a missing page under its parent', async () => {
  const { calls, request } = fakeConfluence({ results: [] }, { id: '7' });
  assert.deepEqual(await upsert(request, 'Flock', page), { id: '7', action: 'created' });
  assert.equal(calls[0].method, 'GET');
  assert.match(calls[0].path, /spaceKey=Flock&title=Flock%20docs%3A%20Architecture/);
  assert.equal(calls[1].method, 'POST');
  assert.deepEqual(calls[1].body.ancestors, [{ id: '42' }]);
  assert.equal(calls[1].body.body.storage.representation, 'storage');
});

test('upsert updates a changed page with the next version and the content marker', async () => {
  const { calls, request } = fakeConfluence(
    { results: [{ id: '7', version: { number: 3, message: 'source old' } }] },
    {},
  );
  assert.deepEqual(await upsert(request, 'Flock', page), { id: '7', action: 'updated' });
  assert.equal(calls[1].method, 'PUT');
  assert.equal(calls[1].path, '/rest/api/content/7');
  assert.deepEqual(calls[1].body.version, { number: 4, message: 'source abc' });
});

test('upsert leaves an unchanged page alone', async () => {
  const { calls, request } = fakeConfluence({ results: [{ id: '7', version: { number: 3, message: 'source abc' } }] });
  assert.deepEqual(await upsert(request, 'Flock', page), { id: '7', action: 'unchanged' });
  assert.equal(calls.length, 1);
});

const env = {
  CONFLUENCE_BASE_URL: 'https://example.atlassian.net/wiki/',
  CONFLUENCE_EMAIL: 'a@b.c',
  CONFLUENCE_API_TOKEN: 't',
};
const reply = (status, json = {}, headers = {}) => ({
  status,
  ok: status < 300,
  headers: { get: (name) => headers[name] ?? null },
  json: async () => json,
  text: async () => JSON.stringify(json),
});

test('the client refuses to start without credentials', () => {
  assert.throws(() => confluenceClient({ CONFLUENCE_BASE_URL: 'x' }), /CONFLUENCE_EMAIL, CONFLUENCE_API_TOKEN/);
});

test('the client authenticates, retries rate limits and reports failures', async () => {
  const seen = [],
    waits = [];
  const replies = [reply(429, {}, { 'retry-after': '1' }), reply(200, { ok: 1 }), reply(404, { message: 'gone' })];
  const request = confluenceClient(
    env,
    async (url, init) => {
      seen.push({ url, init });
      return replies.shift();
    },
    async (ms) => waits.push(ms),
  );
  assert.deepEqual(await request('GET', '/rest/api/content'), { ok: 1 });
  assert.equal(seen[0].url, 'https://example.atlassian.net/wiki/rest/api/content');
  assert.equal(seen[0].init.headers.Authorization, 'Basic ' + Buffer.from('a@b.c:t').toString('base64'));
  assert.deepEqual(waits, [1000]);
  await assert.rejects(request('PUT', '/rest/api/content/7', {}), /PUT \/rest\/api\/content\/7: 404/);
});

test('a real publish needs the clean ref branch unless forced', () => {
  assert.doesNotThrow(() => publishGuard({ branch: 'dev', ref: 'dev', dirty: false }));
  assert.throws(() => publishGuard({ branch: 'FLOCK-57-x', ref: 'dev', dirty: false }), /Publish from dev/);
  assert.throws(() => publishGuard({ branch: '', ref: 'dev', dirty: false }), /detached HEAD/);
  assert.throws(() => publishGuard({ branch: 'dev', ref: 'dev', dirty: true }), /working tree has changes/);
  assert.doesNotThrow(() => publishGuard({ branch: 'x', ref: 'dev', dirty: true, force: true }));
});

test('arguments parse with and without values', () => {
  assert.deepEqual(parseArgs(['--dry-run', 'out', '--only', 'README.md']), {
    ref: undefined,
    only: 'README.md',
    dryRun: true,
    dryRunDir: 'out',
    force: false,
  });
  assert.deepEqual(parseArgs(['--dry-run', '--force', '--ref', 'main']), {
    ref: 'main',
    only: undefined,
    dryRun: true,
    dryRunDir: undefined,
    force: true,
  });
  assert.deepEqual(parseArgs([]), {
    ref: undefined,
    only: undefined,
    dryRun: false,
    dryRunDir: undefined,
    force: false,
  });
});

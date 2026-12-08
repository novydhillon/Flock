// Publishes the repository's Markdown docs to Confluence. The Markdown stays the source:
// each run overwrites the Confluence copy of every page whose content changed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { headings, pages, parentTitle, root } from './pages.mjs';

const repositoryUrl = 'https://github.com/novydhillon/Flock';
// Languages the Confluence code macro accepts; anything else renders as plain text.
const codeLanguages = { js: 'js', javascript: 'js', json: 'js', sh: 'bash', bash: 'bash', yaml: 'yaml', css: 'css' };
const isExternal = (href) => /^(?:[a-z]+:|\/\/)/i.test(href);

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cdata = (s) => `<![CDATA[${String(s).replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
const plainText = (html) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
const repositoryPath = (source, path) =>
  relative(root, resolve(root, dirname(source), decodeURIComponent(path)))
    .split('\\')
    .join('/');
const contentHash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

function codeMacro(text, lang) {
  const language = codeLanguages[lang],
    title = lang === 'mermaid' ? 'Mermaid diagram source' : '';
  return (
    '<ac:structured-macro ac:name="code">' +
    (language ? `<ac:parameter ac:name="language">${language}</ac:parameter>` : '') +
    (title ? `<ac:parameter ac:name="title">${title}</ac:parameter>` : '') +
    `<ac:plain-text-body>${cdata(text)}</ac:plain-text-body></ac:structured-macro>`
  );
}

/**
 * Converts one page's Markdown to Confluence storage format (XHTML with ac:/ri: macros).
 * Links to published pages, this one included, become Confluence links, with `#slug`
 * fragments mapped to the heading text that Confluence anchors on. Other repository paths
 * link to the file on GitHub at `ref`. `published` maps a source path to { title, anchors }.
 */
export function toStorage(markdown, { source, ref, published }) {
  const renderer = new marked.Renderer();
  renderer.code = ({ text, lang }) => codeMacro(text, (lang || '').trim().toLowerCase());
  // Raw HTML in the Markdown is shown as text, so it can never break the XHTML.
  renderer.html = ({ text }) => escapeXml(text);
  renderer.checkbox = ({ checked }) => (checked ? '☑ ' : '☐ ');
  renderer.link = function ({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    if (isExternal(href)) return `<a href="${escapeXml(href)}">${text}</a>`;
    const [path, fragment] = href.split('#');
    const target = path ? repositoryPath(source, path) : source;
    const page = published.get(target);
    if (page) {
      // An unknown fragment falls back to the top of the page; a same-page link needs no ri:page.
      const anchor = fragment && page.anchors.get(fragment);
      return (
        `<ac:link${anchor ? ` ac:anchor="${escapeXml(anchor)}"` : ''}>` +
        (target === source ? '' : `<ri:page ri:content-title="${escapeXml(page.title)}" />`) +
        `<ac:plain-text-link-body>${cdata(plainText(text))}</ac:plain-text-link-body></ac:link>`
      );
    }
    const url = `${repositoryUrl}/blob/${ref}/${target}${fragment ? '#' + fragment : ''}`;
    return `<a href="${escapeXml(url)}"${title ? ` title="${escapeXml(title)}"` : ''}>${text}</a>`;
  };
  renderer.image = ({ href, text }) => {
    const url = isExternal(href) ? href : `${repositoryUrl}/raw/${ref}/${repositoryPath(source, href)}`;
    return `<ac:image ac:alt="${escapeXml(text)}"><ri:url ri:value="${escapeXml(url)}" /></ac:image>`;
  };
  const html = marked.parse(markdown, { renderer, gfm: true, async: false });
  // Storage format is XML: void elements must be self-closed.
  return html.replace(/<(br|hr)>/g, '<$1 />');
}

function banner(source, ref, sha) {
  const url = `${repositoryUrl}/blob/${ref}/${source}`;
  return (
    '<ac:structured-macro ac:name="info"><ac:rich-text-body><p>' +
    `Published from <a href="${escapeXml(url)}">${escapeXml(source)}</a> on <code>${escapeXml(ref)}</code> at <code>${escapeXml(sha.slice(0, 12))}</code>. ` +
    'The Markdown in the repository is the source: edit it there, because the next publish overwrites changes made here.' +
    '</p></ac:rich-text-body></ac:structured-macro>'
  );
}

const parentStorage =
  `<p>Readable copies of the Markdown documentation in the <a href="${repositoryUrl}">Flock repository</a>. ` +
  'The repository is the source; these pages are overwritten on each publish.</p>' +
  '<ac:structured-macro ac:name="children" />';

export function buildPages({ ref, sha }) {
  const markdown = new Map(pages.map((p) => [p.source, readFileSync(resolve(root, p.source), 'utf8')]));
  const published = new Map(
    pages.map((p) => [
      p.source,
      { title: p.title, anchors: new Map(headings(markdown.get(p.source)).map((h) => [h.id, h.text])) },
    ]),
  );
  return pages.map((page) => {
    const storage =
      banner(page.source, ref, sha) + toStorage(markdown.get(page.source), { source: page.source, ref, published });
    // The hash leaves out the commit SHA so a page whose content is unchanged isn't republished.
    return { ...page, storage, hash: contentHash(storage.replace(sha.slice(0, 12), '')) };
  });
}

export function confluenceClient(env, fetchImpl = fetch, wait = (ms) => new Promise((r) => setTimeout(r, ms))) {
  const missing = ['CONFLUENCE_BASE_URL', 'CONFLUENCE_EMAIL', 'CONFLUENCE_API_TOKEN'].filter((k) => !env[k]);
  if (missing.length) throw new Error(`Set ${missing.join(', ')} (see scripts/README.md).`);
  const base = env.CONFLUENCE_BASE_URL.replace(/\/+$/, '');
  const auth = 'Basic ' + Buffer.from(`${env.CONFLUENCE_EMAIL}:${env.CONFLUENCE_API_TOKEN}`).toString('base64');
  return async function request(method, path, body) {
    for (let attempt = 0; ; attempt++) {
      const response = await fetchImpl(base + path, {
        method,
        headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      if (response.status === 429 && attempt < 4) {
        await wait(Number(response.headers.get('retry-after') || 2 ** attempt) * 1000);
        continue;
      }
      if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
      return response.json();
    }
  };
}

// A page created by this run carries no version message, so the next run updates it once more.
export async function upsert(request, space, { title, storage, hash, ancestorId }) {
  const query = `/rest/api/content?spaceKey=${encodeURIComponent(space)}&title=${encodeURIComponent(title)}&expand=version`;
  const [existing] = (await request('GET', query)).results;
  const marker = `source ${hash}`;
  const body = { storage: { value: storage, representation: 'storage' } };
  const ancestors = ancestorId ? [{ id: ancestorId }] : undefined;
  if (!existing) {
    const created = await request('POST', '/rest/api/content', {
      type: 'page',
      title,
      space: { key: space },
      ancestors,
      body,
    });
    return { id: created.id, action: 'created' };
  }
  if (existing.version?.message === marker) return { id: existing.id, action: 'unchanged' };
  await request('PUT', `/rest/api/content/${existing.id}`, {
    type: 'page',
    title,
    ancestors,
    body,
    version: { number: existing.version.number + 1, message: marker },
  });
  return { id: existing.id, action: 'updated' };
}

/** Refuses a real publish of anything but the clean `ref` branch, so unmerged text never reaches Confluence. */
export function publishGuard({ branch, ref, dirty, force }) {
  if (force) return;
  if (branch !== ref) throw new Error(`Publish from ${ref}, not ${branch || 'a detached HEAD'} (or pass --force).`);
  if (dirty) throw new Error('The working tree has changes; commit or discard them first (or pass --force).');
}

export function parseArgs(args) {
  const value = (name) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : undefined;
  };
  return {
    ref: value('--ref'),
    only: value('--only'),
    dryRun: args.includes('--dry-run'),
    dryRunDir: value('--dry-run'),
    force: args.includes('--force'),
  };
}

async function main(args, env) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  const options = parseArgs(args);
  const ref = options.ref || env.CONFLUENCE_DOCS_REF || 'dev';
  const built = buildPages({ ref, sha: git('rev-parse', 'HEAD') }).filter(
    (p) => !options.only || p.source === options.only,
  );
  if (options.only && !built.length)
    throw new Error(`${options.only} is not a published page (scripts/docs/pages.mjs).`);
  if (options.dryRun) {
    const out = resolve(options.dryRunDir || resolve(root, 'dist/confluence'));
    mkdirSync(out, { recursive: true });
    for (const page of built) writeFileSync(resolve(out, page.source.replaceAll('/', '__') + '.xml'), page.storage);
    console.log(`Wrote ${built.length} storage-format pages to ${out}; nothing published.`);
    return;
  }
  publishGuard({
    branch: git('branch', '--show-current'),
    ref,
    dirty: git('status', '--porcelain') !== '',
    force: options.force,
  });
  const request = confluenceClient(env);
  const space = env.CONFLUENCE_SPACE_KEY || 'Flock';
  const parent = await upsert(request, space, {
    title: parentTitle,
    storage: parentStorage,
    hash: contentHash(parentStorage),
  });
  for (const page of built) {
    const { id, action } = await upsert(request, space, { ...page, ancestorId: parent.id });
    console.log(`${action.padEnd(9)} ${page.source} -> ${page.title} (${id})`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main(process.argv.slice(2), process.env).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });

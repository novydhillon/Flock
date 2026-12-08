// Publishes the repository's Markdown docs to Confluence. The Markdown stays the source:
// each run overwrites the Confluence copy of every page whose Markdown changed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { pages, parentTitle, root } from './pages.mjs';

const repositoryUrl = 'https://github.com/novydhillon/Flock';
// Languages the Confluence code macro accepts; anything else renders as plain text.
const codeLanguages = { js: 'js', javascript: 'js', json: 'js', sh: 'bash', bash: 'bash', yaml: 'yaml', css: 'css' };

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
 * Links to other published pages become Confluence page links; other repository paths
 * link to the file on GitHub at `ref`.
 */
export function toStorage(markdown, { source, ref, titleFor }) {
  const renderer = new marked.Renderer();
  renderer.code = ({ text, lang }) => codeMacro(text, (lang || '').trim().toLowerCase());
  // Raw HTML in the Markdown is shown as text, so it can never break the XHTML.
  renderer.html = ({ text }) => escapeXml(text);
  renderer.checkbox = ({ checked }) => (checked ? '☑ ' : '☐ ');
  renderer.link = function ({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    if (/^(?:[a-z]+:|\/\/)/i.test(href)) return `<a href="${escapeXml(href)}">${text}</a>`;
    const [path, fragment] = href.split('#');
    if (!path) return `<a href="#${escapeXml(fragment || '')}">${text}</a>`;
    const target = relative(root, resolve(root, dirname(source), decodeURIComponent(path)))
      .split('\\')
      .join('/');
    const pageTitle = titleFor(target);
    if (pageTitle)
      return `<ac:link><ri:page ri:content-title="${escapeXml(pageTitle)}" /><ac:plain-text-link-body>${cdata(plainText(text))}</ac:plain-text-link-body></ac:link>`;
    const url = `${repositoryUrl}/blob/${ref}/${target}${fragment ? '#' + fragment : ''}`;
    return `<a href="${escapeXml(url)}"${title ? ` title="${escapeXml(title)}"` : ''}>${text}</a>`;
  };
  renderer.image = ({ href, text }) => {
    const url = /^(?:[a-z]+:|\/\/)/i.test(href)
      ? href
      : `${repositoryUrl}/raw/${ref}/${relative(root, resolve(root, dirname(source), href))
          .split('\\')
          .join('/')}`;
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

export function buildPages({ ref, sha }) {
  const titles = new Map(pages.map((p) => [p.source, p.title]));
  return pages.map((page) => {
    const markdown = readFileSync(resolve(root, page.source), 'utf8');
    const storage =
      banner(page.source, ref, sha) + toStorage(markdown, { source: page.source, ref, titleFor: (t) => titles.get(t) });
    const hash = createHash('sha256')
      .update(storage.replace(sha.slice(0, 12), ''))
      .digest('hex')
      .slice(0, 16);
    return { ...page, storage, hash };
  });
}

function confluenceClient(env) {
  const missing = ['CONFLUENCE_BASE_URL', 'CONFLUENCE_EMAIL', 'CONFLUENCE_API_TOKEN'].filter((k) => !env[k]);
  if (missing.length) throw new Error(`Set ${missing.join(', ')} (see scripts/README.md).`);
  const base = env.CONFLUENCE_BASE_URL.replace(/\/+$/, '');
  const auth = 'Basic ' + Buffer.from(`${env.CONFLUENCE_EMAIL}:${env.CONFLUENCE_API_TOKEN}`).toString('base64');
  return async function request(method, path, body) {
    for (let attempt = 0; ; attempt++) {
      const response = await fetch(base + path, {
        method,
        headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      if (response.status === 429 && attempt < 4) {
        await new Promise((r) => setTimeout(r, Number(response.headers.get('retry-after') || 2 ** attempt) * 1000));
        continue;
      }
      if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
      return response.json();
    }
  };
}

async function upsert(request, space, { title, storage, hash, ancestorId }) {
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

function option(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main(args, env) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  const ref = option(args, '--ref') || env.CONFLUENCE_DOCS_REF || 'dev';
  const sha = git('rev-parse', 'HEAD');
  const only = option(args, '--only');
  const built = buildPages({ ref, sha }).filter((p) => !only || p.source === only);
  if (only && !built.length) throw new Error(`${only} is not a published page (scripts/docs/pages.mjs).`);
  const dryRun = option(args, '--dry-run');
  if (args.includes('--dry-run')) {
    const out = resolve(dryRun && !dryRun.startsWith('--') ? dryRun : resolve(root, 'dist/confluence'));
    mkdirSync(out, { recursive: true });
    for (const page of built) writeFileSync(resolve(out, page.source.replaceAll('/', '__') + '.xml'), page.storage);
    console.log(`Wrote ${built.length} storage-format pages to ${out}; nothing published.`);
    return;
  }
  const request = confluenceClient(env);
  const space = env.CONFLUENCE_SPACE_KEY || 'Flock';
  const parent = await upsert(request, space, {
    title: parentTitle,
    storage:
      '<p>Readable copies of the Markdown documentation in the <a href="' +
      repositoryUrl +
      '">Flock repository</a>. The repository is the source; these pages are overwritten on each publish.</p>' +
      '<ac:structured-macro ac:name="children" />',
    hash: 'parent-v1',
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

import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { marked } from 'marked';
import { headings, pages, parentTitle, root } from './pages.mjs';

const errors = [];
const read = (path) => readFileSync(path, 'utf8');

export const headingIds = (markdown) => headings(markdown).map((h) => h.id);

export function localLinks(markdown) {
  const links = [];
  marked.walkTokens(marked.lexer(markdown, { gfm: true }), (token) => {
    if ((token.type === 'link' || token.type === 'image') && !/^(?:[a-z]+:|\/\/)/i.test(token.href))
      links.push(token.href);
  });
  return links;
}

const pageSources = new Set(pages.map((p) => resolve(root, p.source)));
const idsByFile = new Map();
const idsOf = (file) => {
  if (!idsByFile.has(file)) idsByFile.set(file, new Set(headingIds(read(file))));
  return idsByFile.get(file);
};
let checkedLinks = 0,
  diagrams = 0;
for (const page of pages) {
  const file = resolve(root, page.source);
  if (!existsSync(file)) {
    errors.push(`${page.source}: listed page is missing`);
    continue;
  }
  const markdown = read(file);
  const ids = headingIds(markdown);
  if (new Set(ids).size !== ids.length) errors.push(`${page.source}: duplicate heading ID`);
  for (const href of localLinks(markdown)) {
    const [path, fragment] = href.split('#'),
      target = path ? resolve(dirname(file), decodeURIComponent(path)) : file;
    checkedLinks++;
    if (!existsSync(target)) {
      errors.push(`${page.source}: broken local link ${href}`);
      continue;
    }
    if (fragment && pageSources.has(target) && !idsOf(target).has(fragment))
      errors.push(`${page.source}: missing anchor ${href}`);
  }
  diagrams += (markdown.match(/^```mermaid\s*$/gm) || []).length;
}
// docs/AGENTS.md carries the page-to-Confluence mapping for readers; keep it in step with pages.mjs.
const agentsGuide = read(resolve(root, 'docs/AGENTS.md'));
if (!agentsGuide.includes(`*${parentTitle}*`)) errors.push(`docs/AGENTS.md: name the "${parentTitle}" parent page`);
for (const page of pages)
  if (!agentsGuide.includes(`| \`${page.source}\` | ${page.title} |`))
    errors.push(`docs/AGENTS.md: mapping row missing or stale for ${page.source}`);
if (diagrams < 5) errors.push('Expected meaningful system diagrams in documentation.');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    `Documentation checks passed: ${pages.length} pages, ${checkedLinks} local links/anchors, ${diagrams} diagrams.`,
  );

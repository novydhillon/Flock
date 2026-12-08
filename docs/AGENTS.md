# Documentation and tracker notes

These notes add to the root [AGENTS.md](../AGENTS.md). They cover editing `docs/`, the tracker and the Confluence copies.

## Markdown is the source; Confluence holds copies — 7 December 2026

- Edit Markdown only. The generated `docs/html/` site is retired (FLOCK-57). Readable copies are published to the *Flock documentation* page in the Confluence **Flock** space by `npm run docs:publish` (`scripts/docs/publish-confluence.mjs`). Don't edit those pages in Confluence: the next publish overwrites them.
- The published pages are listed in `pages` in `scripts/docs/pages.mjs`: `docs/README.md`, REQUIREMENTS, ARCHITECTURE, ASSETS, `systems/*.md`, DEVELOPMENT, `validation/P0-P1.md`, ISSUES, ISSUES_CLOSED, QUALITY, REVIEW and the root `README.md`, each with its Confluence title. A new page must be added to that list. The `AGENTS.md` files, their `CLAUDE.md`/`GEMINI.md` import stubs, `docs/agents/` and `docs/adr/` are not published.
- After a docs change merges into `dev`, publish from an up-to-date `dev` checkout. Publishing needs `CONFLUENCE_BASE_URL`, `CONFLUENCE_EMAIL` and `CONFLUENCE_API_TOKEN`; agents without them leave a note on the Jira issue that the pages still need publishing. `npm run docs:publish -- --dry-run` converts without publishing.

## What `docs:check` enforces

- Local links resolve, and anchors into published pages match a heading. Heading IDs are unique on each page, and there are at least five Mermaid diagrams.
- The active overview table in `docs/ISSUES.md` (under `## Work overview`) and the detail headings (`### F-...`) match one to one. Every active detail ID also appears in `docs/REQUIREMENTS.md` (ranges such as `F-055–F-060` count).
- No Done or Closed rows remain in the active overview. Every closed overview row in `docs/ISSUES_CLOSED.md` has every cell struck through (`~~...~~`), a matching detail heading, and a struck-through title after its ID. An ID must not appear in both overviews.
- `scripts/docs/mermaid.test.mjs` parses every Mermaid diagram with the pinned Mermaid version, and `scripts/docs/publish-confluence.test.mjs` checks that every page converts to well-formed Confluence storage format.

## Tracker workflow — Jira from 7 December 2026

- Active work lives in Jira project **FLOCK**, never in GitHub Issues or these files. See "Work tracking — Jira" in the root [AGENTS.md](../AGENTS.md).
- `docs/ISSUES.md` and `docs/ISSUES_CLOSED.md` are frozen history. Don't add, move or restate items; a migrated item's Jira issue has a `legacy-<ID>` label. Their structure rules in `docs:check` stay in force until the tracker retirement issue removes them, so don't edit them in ways that break those rules.
- Requirements still live in `docs/REQUIREMENTS.md`. New requirement sections cite the FLOCK key instead of an `F-` ID.

## Keeping records honest

- Append dated sections (`— 19 October 2026`, America/Creston) and state clearly which statement is current. Do not rewrite historical evidence. Mark it superseded instead.
- Review rounds and rework are logged as PR comments (`docs/agents/coordinator.md`), and deployment evidence goes on the Jira issue. `docs/QUALITY.md` (runtime batches) and `docs/REVIEW.md` (documentation reviews) are frozen history from 7 December 2026, as is the publication evidence in `docs/validation/*.json`.
- Keep source completion, review, publication and user acceptance as separate milestones. Never describe headless or DOM checks as rendered, device or listening evidence.


## Deployment runbook consistency — 19 October 2026

Superseded 7 December 2026: deploy only through the Deploy Flock workflow (root AGENTS.md, "Deployment"); the connector-only gh-pages fallback is retired. The workflow keeps the destination guards, unrelated Pages paths and live-hash verification.


## Repeatable work — 6 November 2026

Follow the root repeatable-work rule: on the fourth occurrence, save or extend a documented workflow and reusable tools under `scripts/`. Consult [the tool catalog](../scripts/README.md) first; preserve the checks and authorization gates for this area.

## Current delivery and formatting - 10 November 2026

Follow the root readable-source policy: pinned Prettier, readable Dev/QA output, minified production output, independent game/tracker entry points and explicitly authorized `/dev_performance/` staging for F-PERF-002. This supersedes older dense-source guidance. See current DEVELOPMENT.md and scripts/README.md.

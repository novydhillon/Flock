# Documentation and tracker notes

These notes add to the root [AGENTS.md](../AGENTS.md). They cover editing `docs/`, the tracker and the Confluence copies.

## Markdown is the source; Confluence holds copies — 7 December 2026

- Edit Markdown only. The generated `docs/html/` site is retired (FLOCK-57). Readable copies are published to the *Flock documentation* page in the Confluence **Flock** space by `npm run docs:publish` (`scripts/docs/publish-confluence.mjs`). Don't edit those pages in Confluence: the next publish overwrites them.
- The published pages are listed in `pages` in `scripts/docs/pages.mjs`. A new page must be added there and to the table below; `docs:check` fails if the two differ. The `AGENTS.md` files, their `CLAUDE.md`/`GEMINI.md` import stubs, `docs/agents/` and `docs/adr/` are not published.

| Markdown source | Confluence page (child of *Flock documentation*) |
| --- | --- |
| `docs/README.md` | Flock docs: Start here |
| `docs/REQUIREMENTS.md` | Flock docs: Requirements |
| `docs/ARCHITECTURE.md` | Flock docs: Architecture |
| `docs/ASSETS.md` | Flock docs: 3D asset pipeline |
| `docs/ART_STYLE.md` | Flock docs: Art style guide |
| `docs/systems/GAMEPLAY.md` | Flock docs: Gameplay & progression |
| `docs/systems/WORLD.md` | Flock docs: World & navigation |
| `docs/systems/PRESENTATION.md` | Flock docs: Rendering, nature & audio |
| `docs/DEVELOPMENT.md` | Flock docs: Development & release |
| `docs/validation/P0-P1.md` | Flock docs: P0 / P1 validation |
| `docs/ISSUES.md` | Flock docs: Issue tracker (frozen) |
| `docs/ISSUES_CLOSED.md` | Flock docs: Closed issues (frozen) |
| `docs/QUALITY.md` | Flock docs: Quality record (frozen) |
| `docs/REVIEW.md` | Flock docs: Documentation reviews (frozen) |
| `README.md` | Flock docs: Project README |

- Publish after a docs change reaches `dev`, from a clean, up-to-date `dev` checkout; the publisher refuses any other branch or a dirty tree. Publishing needs `CONFLUENCE_BASE_URL`, `CONFLUENCE_EMAIL` and `CONFLUENCE_API_TOKEN`. Docs usually reach `dev` through the human's epic → `dev` merge, so the agent that opens that PR lists the changed pages on the epic's `[Human] Review and merge` task; whoever holds the token publishes after the merge. `npm run docs:publish -- --dry-run` converts without publishing.

## What `docs:check` enforces

- Local links resolve, and anchors into published pages match a heading. Heading IDs are unique on each page, and there are at least five Mermaid diagrams.
- The active overview table in `docs/ISSUES.md` (under `## Work overview`) and the detail headings (`### F-...`) match one to one. Every active detail ID also appears in `docs/REQUIREMENTS.md` (ranges such as `F-055–F-060` count).
- No Done or Closed rows remain in the active overview. Every closed overview row in `docs/ISSUES_CLOSED.md` has every cell struck through (`~~...~~`), a matching detail heading, and a struck-through title after its ID. An ID must not appear in both overviews.
- `scripts/docs/mermaid.test.mjs` parses every Mermaid diagram with the pinned Mermaid version, and `scripts/docs/publish-confluence.test.mjs` checks that every page converts to well-formed Confluence storage format.

## Tracker workflow — Jira from 7 December 2026

- Active work lives in Jira project **FLOCK**, never in GitHub Issues or these files. See "Work tracking — Jira" in the root [AGENTS.md](../AGENTS.md).
- `docs/ISSUES.md` and `docs/ISSUES_CLOSED.md` are frozen history. Don't add, move or restate items; a migrated item's Jira issue has a `legacy-<ID>` label. `docs:check` no longer enforces their structure (the standalone tracker site and its rules were retired in FLOCK-40); it still checks every local link and anchor in them.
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

Follow the root readable-source policy: pinned Prettier, readable Dev/QA output, minified production output, `npm test` and `npm run format:check` covering everything (no scope arguments) and explicitly authorized `/dev_performance/` staging for F-PERF-002. This supersedes older dense-source guidance. See current DEVELOPMENT.md and scripts/README.md.

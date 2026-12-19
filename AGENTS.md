# Flock — Agent Guide

Flock is a static Three.js herding game built with Vite and plain ES modules, published to GitHub Pages. These rules apply to every coding agent (Claude Code, Codex, agy and others) and to human contributors. Explicit user instructions take precedence. Record an explicit waiver when one is given; never infer one.

Product requirements: [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md). Architecture and contracts: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and the system pages in `docs/systems/` (GAMEPLAY, WORLD, PRESENTATION). Long documents grow by dated sections, so trust the newest dated section and the source over older prose.

Claude Code (through `CLAUDE.md`), Gemini CLI and agy (through `GEMINI.md`) and Codex load this file in every session, so it holds only the map and the rules every agent needs. Keep it short and stable: each edit invalidates the prompt cache of every session that loads it.

## One instruction file for every agent

`AGENTS.md` is the only rules file to edit. `CLAUDE.md` and `GEMINI.md` beside it contain just `@AGENTS.md`, an import that Claude Code and Gemini CLI both follow, so every agent reads the same rules on every platform. Folder guides follow the same pattern in `src/`, `tests/` and `docs/`: read the folder's `AGENTS.md` before you change files there.

## Processes (load only when needed)

| Use | When |
| --- | --- |
| `/work-issue` skill | Picking, building, reviewing, merging and closing a FLOCK issue |
| `/blind-review` skill | Any blind review round, and logging it on the PR |
| `/epic-handoff` skill | Opening an epic → `dev` PR, with a deployed and local build for the human |
| `/session-handoff` skill | Writing a handoff so a new session can continue |
| [`docs/agents/coordinator.md`](docs/agents/coordinator.md) | Sub-agents, model and review tiers, Jira status, token and cache rules, Definition of Done |
| [`docs/agents/git-workflow.md`](docs/agents/git-workflow.md) | The branch model in full: issue, epic, `dev`, `main` |
| [`docs/agents/testing.md`](docs/agents/testing.md) | Before you write or review tests |
| [`docs/agents/pr-descriptions.md`](docs/agents/pr-descriptions.md) | Before you write a PR description |
| [`docs/agents/escaped-defects.md`](docs/agents/escaped-defects.md) | When a defect escapes a signed-off review |
| [`docs/agents/codex-rules.md`](docs/agents/codex-rules.md) | Codex's rules (Codex reads them first) |
| `.claude/agents/*.md` | The `issue-driver`, `codex-worker`, `worker`, `reviewer`, `agy-reviewer` and `bookkeeper` sub-agents |
| [`docs/adr/`](docs/adr/README.md) | Before an architectural change: the recorded decisions and how to propose a new one |

## Work tracking — Jira

Work is tracked in Jira project **FLOCK** on `novyd.atlassian.net` (cloud id `46cd9ba1-637e-4190-8acf-5b306d9f12a9`). Planning pages live in the Confluence **Flock** space. Commit messages start with `FLOCK-<n>: `. <!-- markdownlint-disable-line MD038 -->

- **Jira is the source of truth** for active work from 7 December 2026. `docs/ISSUES.md` and `docs/ISSUES_CLOSED.md` are frozen history: don't add or change items there. Each migrated issue carries its old ID as a `legacy-<ID>` label (for example `legacy-F-BIRD-001`) and in its description, so older links still resolve.
- **Every issue has:** acceptance criteria, a parent epic, a priority (P0 Highest … P4 Lowest), an owner label (`ai` or `human`, plus `[Human]` in the title for human work) and **Blocks** links to whatever depends on it.
- **Statuses:** To Do → In Progress → In Review → Done, plus Blocked. Implemented work waits in **In Review** until the user accepts it; merging into an epic branch is not acceptance, and a review sign-off is never user sign-off. Done means accepted (or closed with a reason in a comment).
- **Found missing work?** Don't expand scope. Create a FLOCK issue in the right epic with the priority, owner label and Blocks links, and mention it in your PR. Out-of-scope findings from a review become issues too, with a type label (`bug`, `tech-debt`, `refactor`, `performance`, `security`, `docs`).

## Rules for every agent

- **Codex and agy** run as tools that Claude drives. The rules in your prompt come first (`docs/agents/codex-rules.md` for Codex, the reviewer rules for agy). Model routing, sub-agents, Jira, commits, pushes, PRs and deployments are Claude's job: don't do them unless your prompt says so.
- **Sub-agents and models.** Use sub-agents for separable work (research, scaffolding, tests, review). Day-to-day building goes to Codex CLI (`codex-worker`); Claude Sonnet, or Opus for complex or architectural work where mistakes are costly (geometry, navigation, the simulation/render contract, save migrations), as `worker`; Haiku for bookkeeping and for driving Codex and agy; agy (Gemini Neon) for T3 reviews. **Never above Claude Opus `high`, Codex `gpt-6.1-sol` `high` or agy `gemini-4-neon-high` without the human's approval.** A user's explicit model or effort choice overrides these defaults. To use a different model, spawn a sub-agent; never switch the main thread's model.
- **Blind review before the merge.** A fresh `reviewer` or `agy-reviewer` reviews the change from a review packet only: the diff, the issue's acceptance criteria and the referenced requirement and architecture sections, never the author's reasoning, earlier reviews or the conversation. Every in-scope finding is fixed; any rejected finding is noted in the PR with the reason. The reviewer signs off only with no blocker and no should-fix finding open.
- **No architectural changes without approval.** This covers new layers or modules that cross the ownership boundaries in `src/AGENTS.md`, new runtime dependencies, coupling simulation to rendering, changes to the saved profile (`flock-foundry-v1`), changes to the deployment destinations, and anything that contradicts `docs/REQUIREMENTS.md`. Propose an ADR (`docs/adr/`) or comment on the issue, move it to Blocked, and wait for the human.
- **Scope.** Do only what the issue asks. Refactor only when it's small and necessary, meaning the ticket can't be done cleanly without it. Anything larger becomes a `refactor` issue.
- **Engineering standards:** follow the patterns in the codebase. ES modules, direct imports, no new dependency without a stated reason, pinned Prettier formatting. Clear names, small functions, no dead code, no speculative abstractions. Comment why, not what.
- **Tests** follow [`docs/agents/testing.md`](docs/agents/testing.md): happy, unhappy and degenerate paths; substitutes only at browser boundaries (DOM, Canvas, WebGL, WebGPU, WebAudio, storage, clock); bug fixes start with a failing test.
- **User-facing text** (UI strings, tips, toasts, store copy) follows the `humanizer` skill; the coordinator runs it as the final pass.

## Repeatable workflows and tools

- Check the [tool catalog](scripts/README.md) before writing an ad-hoc script, and prefer running an existing tool.
- Once a task has been done three times, the fourth occurrence creates or extends a parameterized tool under `scripts/` before finishing. Count across sessions when history shows it. Document prerequisites, invocation, inputs, outputs, side effects and limits in `scripts/README.md`.
- Tools must not hold credentials or machine-specific paths, and creating a tool never authorizes its publishing or destructive steps.

## Git workflow (mandatory)

Agents use shell `git` and `gh` (signed in as the agent account) for repository work. Branches nest by Jira hierarchy (issue → epic → `dev` → `main`), and work flows upward through PRs only. Details: [`docs/agents/git-workflow.md`](docs/agents/git-workflow.md).

- **Never commit or push directly to `main`, `dev`, `gh-pages` or an epic branch** (`FLOCK-<epic>-<slug>`). They change only through merged PRs. Branch protection isn't enforced server-side, so this rule and the local git hooks (`docs/agents/git-workflow.md`) are the enforcement. Never use `--no-verify` to dodge them.
- Issue branches are `FLOCK-<n>-<short-slug>`, in `.worktrees/<branch>` (gitignored), made from the up-to-date epic branch. Never write git config in a worktree; pass settings per command (`git -c core.autocrlf=false …`).
- The agent merges only its own signed-off issue PRs into an epic branch. The human merges everything into `dev` and `main`.
- **One epic at a time:** after opening an epic → `dev` PR, stop until the human merges it.

## Commands

Use Node.js 22.12 or newer (`package.json` `engines`). Run everything from the repository root; run `npm ci` first in a fresh checkout or worktree.

| Purpose | Command | Notes |
| --- | --- | --- |
| Dev server (QA enabled) | `npm run dev` | Vite on `0.0.0.0`. WebGL 2 required |
| Focused tests | `node --test tests/<name>.test.js` | Run these while iterating |
| All tests | `npm test` | Built-in Node runner, under a minute |
| Format | `npm run format` / `npm run format:check` | Pinned Prettier 3.6.2 |
| Docs | `npm run docs:check`; `npm run docs:publish` after a docs change merges into `dev` | Markdown is the source; Confluence holds published copies (see `docs/AGENTS.md`) |
| Release / dev build | `npm run build` / `npm run build:dev` | `dist/`, relative base. QA only in the dev build |
| Artifact mode check | `node scripts/check-build-mode.mjs release` or `... development` | On the matching `dist/` |
| **Full gate** | `npm run format:check && npm run build:checked:production && npm run build:checked:dev` | docs:check, tests, both builds and their mode checks. Run before a PR opens and on its final commit before it merges: it is the check of record |

**No GitHub CI.** To save Actions minutes, the owner turned off the push-triggered check workflows on 18 December 2026. Verify every change locally: focused tests while iterating, the full gate before merging, and post its result (commit SHA, test counts) on the PR. Deploy Flock still runs on GitHub, on demand, and is the only deployment path. Only the owner turns the checks back on (`gh workflow enable deploy-dev2.yml`). See [`docs/ci.md`](docs/ci.md).

## Deployment

- **Every branch other than `main` deploys to `https://novydhillon.github.io/Flock/dev/`** (`dev/` on `gh-pages`); `main` alone deploys to the production root. `dev_performance` is a named exception for performance staging only.
- Deploy only through the **Deploy Flock** workflow: `gh workflow run deploy-pages.yml --ref <branch> -f environment=dev`, then watch it with `gh run watch`. Never write a per-task deployment script, push to `gh-pages` by hand, or restore the retired dev2 helper.
- A passing build is not deployment. After the run, compare the live HTML and emitted asset hashes against the checked build and record the source SHA, run and limits on the Jira issue.
- **Production needs the user's authorization** (`-f environment=production -f confirm_production=deploy-production`, from `main` only). Never deploy, open a PR to `main` or publish without the user asking. Preserve existing `dev2/`, legacy `flock/` and unrelated Pages content.

## Project facts that are easy to get wrong

- Public levels are 1–100. `level.index` and saved completion indexes are 0–99. QA level 0 is the tutorial.
- The ground plane is `x`/`z`; `y` is elevation. Headings are radians.
- The simulation must not depend on rendering. `src/simulation/` and `src/world/` own physics, collision, delivery and profile state; the renderer only reads them.
- QA code is development-only. `vite.config.js` sets `__FLOCK_QA__` for modes `development` and `qa`. Release artifacts must contain no QA files or identifiers (`scripts/check-build-mode.mjs`).
- Saved progress lives in `localStorage` under `flock-foundry-v1` (a version-2 profile). Never change saved keys or ledger semantics without a migration and tests.
- Cloud sessions have not been able to create a WebGL 2 context. Headless tests and scores never establish rendered appearance, sound, touch feel or phone FPS; record those checks as pending until someone observes them on a device.
- Clouds (F-008) are deferred; `src/rendering/weather/atmosphere.js` is dormant on purpose.

## Handoff

Before ending, push the issue branch, update the Jira issue (status, PR link, evidence, remaining device checks) and say plainly what is implemented, reviewed, merged, deployed and still awaiting the user's acceptance. Never claim a blocked check or deployment as done. For a long session, write a `/session-handoff`.

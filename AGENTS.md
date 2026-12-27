# Flock — Agent Guide

Flock is a static Three.js herding game built with Vite and plain ES modules, published to GitHub Pages. These rules apply to every coding agent (Claude Code, Codex, Gemini CLI and others) and to human contributors. Explicit user instructions take precedence. Record an explicit waiver when one is given; never infer one.

Product requirements: [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md). Architecture and contracts: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and the system pages in `docs/systems/` (GAMEPLAY, WORLD, PRESENTATION). Long documents grow by dated sections, so trust the newest dated section and the source over older prose.

## One instruction file for every agent

`AGENTS.md` is the only rules file to edit. `CLAUDE.md` and `GEMINI.md` beside it contain just `@AGENTS.md`, an import that Claude Code and Gemini CLI both follow, so every agent reads the same rules on every platform (the earlier symlinks read as a bare path on Windows checkouts without `core.symlinks`). Folder guides follow the same pattern in `src/`, `tests/` and `docs/`.

Role-specific detail lives in `docs/agents/`, so each agent reads only what its role needs:

| Read | When |
| --- | --- |
| [`docs/agents/coordinator.md`](docs/agents/coordinator.md) | Before you pick or work a Jira issue, spawn sub-agents, run a blind review, open or merge a PR, or deploy. Covers the issue steps, Jira status, the AI review log and the Definition of Done |
| [`docs/agents/testing.md`](docs/agents/testing.md) | Before you write or review tests |
| [`docs/agents/model-creation.md`](docs/agents/model-creation.md) | Before you create or replace a 3D character model |
| [`docs/agents/pr-descriptions.md`](docs/agents/pr-descriptions.md) | Before you write a PR description |
| [`docs/agents/escaped-defects.md`](docs/agents/escaped-defects.md) | When a defect escapes a signed-off review |
| `.claude/agents/*.md` | The `worker`, `reviewer` and `bookkeeper` sub-agent definitions (model, effort, tools, report format) |
| [`docs/adr/`](docs/adr/README.md) | Before an architectural change: the recorded decisions and how to propose a new one |

## Work tracking — Jira

Work is tracked in Jira project **FLOCK** on `novyd.atlassian.net` (cloud id `46cd9ba1-637e-4190-8acf-5b306d9f12a9`). Planning pages live in the Confluence **Flock** space. Commit messages start with `FLOCK-<n>: `. <!-- markdownlint-disable-line MD038 -->

- **Jira is the source of truth** for active work from 7 December 2026. `docs/ISSUES.md` and `docs/ISSUES_CLOSED.md` are frozen history: don't add or change items there. Each migrated issue carries its old ID as a `legacy-<ID>` label (for example `legacy-F-BIRD-001`) and in its description, so older links still resolve.
- **Every issue has:** acceptance criteria, a parent epic, a priority (P0 Highest … P4 Lowest), an owner label (`ai` or `human`, plus `[Human]` in the title for human work) and **Blocks** links to whatever depends on it.
- **Statuses:** To Do → In Progress → In Review → Done, plus Blocked. Implemented work waits in **In Review** until the user accepts it; merging into an epic branch is not acceptance, and a review sign-off is never user sign-off. Done means accepted (or closed with a reason in a comment).
- **Found missing work?** Don't expand scope. Create a FLOCK issue in the right epic with the priority, owner label and Blocks links, and mention it in your PR. Out-of-scope findings from a review become issues too, with a type label (`bug`, `tech-debt`, `refactor`, `performance`, `security`, `docs`).

## Sub-agents, review and scope

- **Use sub-agents** for separable work: research, scaffolding, tests and review. Haiku for bookkeeping, Sonnet by default for building and review, Opus only for complex, multi-file or architectural work where mistakes are costly (geometry, navigation, the simulation/render contract, save migrations). Blind reviews use the risk tier in `docs/agents/coordinator.md` (T0–T3). **Don't go above Opus or above `high` effort without the human's approval.** A user's explicit model or effort choice overrides these defaults.
- **Blind review before the merge.** A fresh `reviewer` sub-agent reviews the change from a review packet: the diff, the issue's acceptance criteria and the referenced requirement and architecture sections, never the author's reasoning, earlier reviews or the conversation. Every in-scope finding is fixed; any rejected finding is noted in the PR with the reason. The reviewer signs off only with no blocker and no should-fix finding open.
- **No architectural changes without approval.** This covers new layers or modules that cross the ownership boundaries in `src/AGENTS.md`, new runtime dependencies, coupling simulation to rendering, changes to the saved profile (`flock-foundry-v1`), changes to the deployment destinations, and anything that contradicts `docs/REQUIREMENTS.md`. Propose an ADR (`docs/adr/`) or comment on the issue, move it to Blocked, and wait for the human.
- **Refactor only when it's small and necessary,** meaning the ticket can't be done cleanly without it. Anything larger becomes a `refactor` issue.
- **Engineering standards:** follow the patterns in the codebase. ES modules, direct imports, no new dependency without a stated reason, pinned Prettier formatting. Clear names, small functions, no dead code, no speculative abstractions. Comment why, not what.
- **Tests** follow [`docs/agents/testing.md`](docs/agents/testing.md): happy, unhappy and degenerate paths; substitutes only at browser boundaries (DOM, Canvas, WebGL, WebAudio, storage, clock); bug fixes start with a failing test.

## Repeatable workflows and tools

- Check the [tool catalog](scripts/README.md) before writing an ad-hoc script, and prefer running an existing tool.
- Once a task has been done three times, the fourth occurrence creates or extends a parameterized tool under `scripts/` before finishing. Count across sessions when history shows it. Document prerequisites, invocation, inputs, outputs, side effects and limits in `scripts/README.md`.
- Agents start browsers only through `scripts/lib/chrome-session.mjs` (no direct Playwright, Puppeteer or headless Chrome launches) and never raise `FLOCK_MAX_CHROME` without human approval.
- Tools must not hold credentials or machine-specific paths, and creating a tool never authorizes its publishing or destructive steps.

## Git workflow (mandatory)

Agents use shell `git` and `gh` (signed in as the agent account) for repository work. This replaces the GitHub-connector-only rule of 18 October 2026. Branches nest by Jira hierarchy, and work flows upward through PRs only:

```text
FLOCK-18-…, FLOCK-19-…   (issue branches, one per story/task)
        │  PR: blind-review sign-off + clean checks + green CI; the agent merges (see docs/agents/coordinator.md)
        ▼
FLOCK-1-<slug>           (epic branch: the epic's work comes together)
        │  PR: full gate green on the epic branch; human review, the human merges
        ▼
dev                      (integration across epics)
        │  PR: human only, after CI is green on dev
        ▼
main                     (production, deploys to the Pages root)
```

- **Never commit or push directly to `main`, `dev`, `gh-pages` or an epic branch.** They change only through merged PRs. Branch protection isn't enforced server-side, so this rule is the enforcement. If you're on one of them with changes, create the right issue branch before committing.
- **Local hook enforces it.** `npm ci` (the `prepare` script, `scripts/install-git-hooks.mjs`) sets `core.hooksPath` to `.githooks/`. The hooks (`pre-commit`, `pre-merge-commit`, `pre-push`, logic in `scripts/protected-branch.mjs`) refuse commits and pushes to `main`, `dev`, `gh-pages` and epic branches, and print why. Epic branches are `FLOCK-<n>-…` where `<n>` is in `EPIC_KEYS` in that script (FLOCK-1 to FLOCK-8; add the key when you create a new epic), so the hook needs no network. Only the `origin/dev` sync below may bypass it, per command: `ALLOW_PROTECTED_BRANCH=<branch> git merge origin/dev`, then `ALLOW_PROTECTED_BRANCH=<branch> git push`, naming that one epic branch. Never use it for anything else, and never use `--no-verify` to dodge the hook. The installer skips in CI, outside a git checkout and when `core.hooksPath` is already set to something else.
- **Epic branch** `FLOCK-<epic>-<slug>`. If it doesn't exist on `origin`, create it from an up-to-date `dev` and push it. Before creating issue branches, merge `origin/dev` into it; a clean merge is the one direct push allowed to an epic branch. On conflict, open a PR instead.
- **Issue branch** `FLOCK-<n>-<short-slug>`, from the up-to-date epic branch. Commit messages are prefixed `FLOCK-<n>: `. <!-- markdownlint-disable-line MD038 -->
- **Parallel sub-agents.** Only issues with no Blocks links between them run in parallel. Each works in its own worktree at `.worktrees/<branch>` (gitignored) on its own issue branch, and opens its own PR into the epic branch.
- **Blockers must be in your branch.** A same-epic blocker counts once merged into the epic branch; a cross-epic blocker counts once its epic is in `dev` and you've synced `dev` into your epic branch.
- **Epic → `dev`:** open it only when every other child issue of the epic is merged into the epic branch (earlier only with the human's OK). Each epic has a `[Human] Review and merge FLOCK-<n> epic branch into dev` task that every other child blocks. Work one epic at a time: after opening the epic → `dev` PR, stop until the human merges it.
- **`dev` → `main`:** the human decides when. Agents may open this PR but never merge it.
- The agent merges only issue PRs into an epic branch that meet the merge conditions in `docs/agents/coordinator.md`. Those PRs open as drafts and every review round is logged as a PR comment. Link every PR on its Jira issue (epic PRs on the epic).

## Commands

Use Node.js 22.12 or newer (`package.json` `engines`; CI uses 22). Run everything from the repository root; run `npm ci` first in a fresh checkout or worktree.

| Purpose | Command | Notes |
| --- | --- | --- |
| Dev server (QA enabled) | `npm run dev` | Vite on `0.0.0.0`. WebGL 2 required |
| Focused tests | `node --test tests/<name>.test.js` | Run these while iterating |
| All tests | `npm test` | Built-in Node runner, under a minute |
| Format | `npm run format` / `npm run format:check` | Pinned Prettier 3.6.2 |
| Docs | `npm run docs:check`; `npm run docs:publish` after a docs change merges into `dev` | Markdown is the source; Confluence holds published copies (see `docs/AGENTS.md`) |
| Release / dev build | `npm run build` / `npm run build:dev` | `dist/`, relative base. QA only in the dev build |
| Artifact mode check | `node scripts/check-build-mode.mjs release` or `... development` | On the matching `dist/` |
| **Full gate** | `npm run format:check && npm run build:checked:production && npm run build:checked:dev` | docs:check, tests, both builds and their mode checks. Run once before a PR opens or merges |

CI (`.github/workflows/deploy-dev2.yml`, historical name) runs the checked build on every pushed branch except `gh-pages`; broken Markdown links fail it. See [`docs/ci.md`](docs/ci.md).

## Deployment

- **Every branch other than `main` deploys to `https://novydhillon.github.io/Flock/dev/`** (`dev/` on `gh-pages`); `main` alone deploys to the production root. `dev_performance` is a named exception for performance staging only.
- Deploy only through the **Deploy Flock** workflow: `gh workflow run deploy-pages.yml --ref <branch> -f environment=dev`, then watch it with `gh run watch`. Never write a per-task deployment script, push to `gh-pages` by hand, or restore the retired dev2 helper.
- Source CI is not deployment. After the run, compare the live HTML and emitted asset hashes against the checked build and record the source SHA, run and limits on the Jira issue.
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

Before ending, push the issue branch, update the Jira issue (status, PR link, evidence, remaining device checks) and say plainly what is implemented, reviewed, merged, deployed and still awaiting the user's acceptance. Never claim a blocked check or deployment as done.

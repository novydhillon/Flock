# ADR 0002: Jira tracking, shell git and the epic branch workflow

- **Status:** Proposed — needs human approval (approving the PR that adds it accepts it)
- **Issue:** none yet; to be linked to the FLOCK process epic
- **Date:** 2026-12-07

## Context

Until now Flock tracked work in `docs/ISSUES.md` with a Markdown archive, recorded reviews in `docs/QUALITY.md` and `docs/REVIEW.md`, and required every repository operation to go through a GitHub MCP connector. That worked for single cloud sessions but made parallel work hard: tracker edits collided, every docs change rewrote the ~600 KB search index through connector calls, and agents had no local worktrees. The sibling Gratitude project runs a tested process with Jira, shell `git`/`gh`, worktrees, fixed sub-agent roles and a tiered blind review.

## Options considered

1. **Keep the Markdown tracker and connector-only git.** No migration cost, but the collision and size problems remain.
2. **Jira for tracking, keep connector-only git.** Fixes tracking, but sub-agents still can't work in parallel worktrees.
3. **Adopt the Gratitude process, adapted to Flock** (chosen).

## Decision

- Active work moves to Jira project **FLOCK**, grouped into epics, with Blocks links for dependencies and `legacy-<ID>` labels for the old IDs. `docs/ISSUES.md`, `ISSUES_CLOSED.md`, `QUALITY.md` and `REVIEW.md` become frozen history.
- Agents use shell `git` and `gh`. Work flows issue branch → epic branch → `dev` → `main` through PRs; the agent may merge blind-reviewed issue PRs into an epic branch, and only the human merges into `dev` and `main`.
- Sub-agents use fixed roles (`worker`, `reviewer`, `bookkeeper`) and blind reviews use risk tiers T0–T3; review rounds are logged as PR comments.
- Flock-specific rules stay: user acceptance on a deployed build is required before Done, non-main builds deploy to `/Flock/dev/` through the Deploy Flock workflow, production needs the user's authorization, and device checks stay separate from test evidence.

## Consequences

- The `tracker/` site and the tracker rules in `npm run docs:check` lose their purpose; retiring them is a separate Jira issue so this change stays docs-only.
- History stays in the frozen Markdown files; links into them keep working.
- Branch protection isn't enforced server-side on the current plan, so the "never push to protected branches" rule depends on agents and, later, a local hook (tracked in Jira).

## How to reverse it

Re-enable the 18 October 2026 connector rule in `AGENTS.md`, export open Jira issues back into `docs/ISSUES.md` using their `legacy-` labels, and unfreeze the quality records.

# Git workflow

Read by: the coordinator and the `issue-driver`, when creating branches, syncing an epic or opening PRs. `AGENTS.md` holds the short form of these rules.

Agents use shell `git` and `gh` (signed in as the agent account) for repository work. This replaces the GitHub-connector-only rule of 18 October 2026. Branches nest by Jira hierarchy, and work flows upward through PRs only:

```text
FLOCK-18-…, FLOCK-19-…   (issue branches, one per story/task)
        │  PR: blind-review sign-off + clean checks + green CI; the agent merges (/work-issue)
        ▼
FLOCK-1-<slug>           (epic branch: the epic's work comes together)
        │  PR: full gate green on the epic branch; human review, the human merges
        ▼
dev                      (integration across epics)
        │  PR: human only, after CI is green on dev
        ▼
main                     (production, deploys to the Pages root)
```

## Rules

- **Never commit or push directly to `main`, `dev`, `gh-pages` or an epic branch.** They change only through merged PRs. Branch protection isn't enforced server-side, so this rule and the git hooks (`.githooks/`, run by `scripts/protected-branch.mjs`) are the enforcement. If you're on one of them with changes, create the right issue branch before committing.
- **Epic branch** `FLOCK-<epic>-<slug>`. The epic is the issue's parent in Jira. If it doesn't exist on `origin`, create it from an up-to-date `dev` and push it (`git push origin origin/dev:refs/heads/FLOCK-<epic>-<slug>`), and add the epic's key to `EPIC_KEYS` in `scripts/protected-branch.mjs` in the first PR into it, so the local hooks protect it.
- **Keep the epic branch current.** Before creating issue branches, merge `origin/dev` into the epic branch. A clean merge is the one direct push allowed to an epic branch (the hooks need `ALLOW_PROTECTED_BRANCH=<epic branch>` for it). On conflict, open a PR instead.
- **Issue branch** `FLOCK-<n>-<short-slug>`, from the up-to-date epic branch, in `.worktrees/<branch>` (gitignored):

  ```sh
  git fetch origin
  git -c core.autocrlf=false worktree add -b FLOCK-<n>-<slug> .worktrees/FLOCK-<n>-<slug> origin/FLOCK-<epic>-<slug>
  (cd .worktrees/FLOCK-<n>-<slug> && npm ci)
  ```

  Commit messages are prefixed `FLOCK-<n>: `. <!-- markdownlint-disable-line MD038 -->
- **Never write git config.** Worktrees share `.git/config`, so pass settings per command (`git -c …`). After creating a worktree, `git config --local --get core.autocrlf` must print nothing; `npm ci`'s `prepare` setting `core.hooksPath=.githooks` is expected.
- **Parallel sub-agents.** Only issues with no Blocks links between them run in parallel. Each works in its own worktree on its own issue branch from the same epic branch, and opens its own PR into it.
- **Blockers must be in your branch.** A same-epic blocker counts once merged into the epic branch; a cross-epic blocker counts once its epic is in `dev` and you've synced `dev` into your epic branch.
- **Epic → `dev`:** open it only when every other child issue of the epic is merged into the epic branch (earlier only with the human's OK). Each epic has a `[Human] Review and merge FLOCK-<n> epic branch into dev` task that every other child blocks. Steps: `/epic-handoff`. **One epic at a time:** after opening the epic → `dev` PR, stop until the human merges it.
- **`dev` → `main`:** the human decides when. Agents may open this PR but never merge it.
- **Who merges.** The human merges every PR, except issue PRs into an epic branch that meet the merge conditions in `/work-issue` (a fresh blind reviewer signed off on the final diff, the full gate is clean on the head commit and CI is green). Those PRs open as drafts and every review round is logged as a PR comment. Link every PR on its Jira issue (epic PRs on the epic).

## Windows notes

- `git push` can hang on the Git Credential Manager prompt. Push with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push …`.
- `format:check` fails on CRLF checkouts. Run the gate in a worktree checked out with `-c core.autocrlf=false`.

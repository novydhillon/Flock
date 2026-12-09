# Coordinating issue work

Read by: the main session that picks issues, spawns sub-agents, runs reviews, opens or merges PRs and deploys. `AGENTS.md` holds the rules every agent needs; this file holds the coordinator's process. Workers and reviewers don't read it: their instructions are in `.claude/agents/`.

## Working an issue

Work is tracked in Jira project **FLOCK** (cloud id `46cd9ba1-637e-4190-8acf-5b306d9f12a9`). The Confluence **Flock** space's *Delivery Plan* page has the same queries.

1. **Pick.** Run this JQL:

   ```text
   project = FLOCK AND issuetype != Epic AND labels = ai AND status = "To Do" ORDER BY priority DESC, Rank ASC
   ```

   Take the first issue whose **Blocks** blockers ("is blocked by" links) are all merged into your base (see "Blockers must be in your branch" in `AGENTS.md`). Never pick `human` issues, or an issue from another epic while an epic → `dev` PR is open and unmerged. If an issue In Progress has a merged PR, move it to In Review for the user's acceptance.
2. **Start.** Add the issue to the active sprint if the project has one, then move it to **In Progress**. Make sure the epic branch exists and is current (`AGENTS.md`, "Git workflow"), then create the worktree:

   ```sh
   git fetch origin
   git worktree add -b FLOCK-<n>-<slug> .worktrees/FLOCK-<n>-<slug> origin/FLOCK-<epic>-<slug>
   (cd .worktrees/FLOCK-<n>-<slug> && npm ci)
   ```

3. **Build.** Hand the issue to a `worker` sub-agent (see "Sub-agents"), or do it yourself if it's tiny. Do only what the acceptance criteria ask and meet the Definition of Done. Commit messages start with `FLOCK-<n>: `. <!-- markdownlint-disable-line MD038 -->
4. **Hand off.** Run the full gate once (`AGENTS.md`, "Commands"), push, and open a **draft** PR into the epic branch with `gh pr create --draft --base FLOCK-<epic>-<slug>`. It uses `.github/pull_request_template.md`, filled in per [`pr-descriptions.md`](pr-descriptions.md). Comment on the Jira issue with the PR link and a 2–4 line summary.
   - **Blind review and log.** Run the blind review below and log every round in the PR conversation (see "AI review log").
   - **Merging into the epic branch.** The agent merges its own issue PR (`gh pr ready <n>` then `gh pr merge <n> --merge`) only when a fresh blind reviewer has signed off on the final diff, the full gate is clean on the head commit and CI is green (`gh pr checks <n>`). Otherwise leave it as a draft, say why in a PR comment and ask the human.
   - **Deploy for acceptance.** After merging, deploy the epic branch to `/Flock/dev/` with Deploy Flock (`AGENTS.md`, "Deployment"), verify the live hashes, then move the issue to **In Review** with the deployed URL, source SHA, run link and the device checks still pending. It stays In Review until the user accepts it.
   - **More work for an open PR?** Check its state first (`gh pr view <n>`). If merged, put the extra work on a new branch with a new PR (same key if in scope, otherwise a new issue). If it's open and marked ready, convert it back (`gh pr ready <n> --undo`) and say why on the PR and the Jira issue.
   - **Jira status during review.** Moderate rework (fixes for findings, added tests, doc corrections) keeps the status. A redesign or change of approach moves the issue back to **In Progress** with a comment saying why.
   - **Jira link direction.** For `createJiraIssueLink` with the Blocks type, `inwardIssue` is the blocker and `outwardIssue` the blocked issue. Check each new link with JQL `issue in linkedIssues(X, "is blocked by")`. The MCP can't delete links, so get it right the first time.
5. **Accept.** When the user accepts the deployed behaviour, move the issue to **Done** and quote the acceptance (who, when, which build) in a comment. If the user rejects it, move it back to **In Progress** with their findings.
6. **Stuck.** If you can't continue (missing access, a decision only the human can make), move the issue to **Blocked** and comment the reason and the question.

### Epic → `dev`

Every epic has a `[Human] Review and merge FLOCK-<n> epic branch into dev` task, created when the epic starts, with the `human` label, assigned to the human, and blocked by every other child issue of the epic. When an epic starts, also add its key to `EPIC_KEYS` in `scripts/protected-branch.mjs` so the local hooks protect its branch. When all the epic's child issues are merged into the epic branch (earlier only with the human's OK):

1. Merge `origin/dev` into the epic branch and run the full gate on it.
2. Open the epic → `dev` PR (human-reviewed, so **not** a draft: the human may merge any open, non-draft PR as soon as it appears).
3. Deploy the epic branch to `/Flock/dev/` and verify it.
4. Post the PR link, the deployed URL and the device checks still pending on that task, and move it to **In Review**.

Work one epic at a time: after opening that PR, stop until the human merges it.

### AI review log

On an issue PR, post each step as a PR comment (`gh pr comment <n> --body-file <file>`) so the human can trace what reviewers required and what rework followed:

1. **Blind review, round N:** first line `**Blind review, round N:** tier T<k> (<model>, <effort>), commit <40-hex SHA>`, then every finding with its severity, `file:line` and suggested fix, and as the last line `**SIGN-OFF: yes**` or `**SIGN-OFF: no**`.
2. **Rework for round N:** the commits, what changed for each finding, and the reason for any finding rejected or filed as an issue.
3. **Final sign-off:** the last round's `SIGN-OFF: yes`, plus the full gate result on the final commit.

Line-specific findings may also be posted as inline review comments with `gh api repos/{owner}/{repo}/pulls/<n>/comments`; start each with "AI reviewer" so reviewer comments are distinguishable from the author's.

## Sub-agents

Use the project agent types in `.claude/agents/`. Each fixes its model, effort, tools and report format, so the spawn prompt only carries the issue.

| Agent | Use for | Model, effort |
| --- | --- | --- |
| `worker` | building an issue, or rework after a review | Sonnet, `high`; Opus, `high` for T3 work |
| `reviewer` | blind review rounds | the review tier's model and effort (below) |
| `bookkeeper` | Jira transitions and comments, PR comments | Haiku, `medium` |

**The ceiling is Opus at `high`** without the human's approval. Haiku only does bookkeeping, never building or review.

### Model and effort by tier

Pick the tier from the diff (`git diff --numstat <base>...<head>`); any match moves it up. `package-lock.json` and binary assets don't count toward line totals.

| Tier | When | Reviewer | Worker |
| --- | --- | --- | --- |
| **T0** docs | Only Markdown or non-executable config, up to 150 changed lines, and no path below | Sonnet, `low` | Sonnet, `high` (or do it yourself) |
| **T1** standard code | Any code under `src/` or `tests/`, or `docs/REQUIREMENTS.md`, up to 800 changed lines | Sonnet, `medium` | Sonnet, `high` |
| **T2** high risk | Delivery and agent paths: `.github/workflows/**`, `scripts/deploy*`, `scripts/check-*`, `scripts/build-checked*`, `vite.config.js`, `package.json`, `AGENTS.md`, `.claude/**`, `.agents/**`, `docs/agents/**`; or 801–2000 changed lines | Sonnet, `high` | Sonnet, `high` |
| **T3** complex or architectural | The simulation/render contract or shared geometry (`src/world/world.js`, `src/simulation/simulation.js`, navigation), the saved profile or its migration (`src/progression/**`), `docs/ARCHITECTURE.md`, `docs/adr/**`, more than 20 code files, or more than 2000 changed lines | **Opus, `high`** | **Opus, `high`** |

- You may raise a tier (subtle timing, audio races, an issue marked high stakes) but never lower it.
- **The worker's model is chosen from the issue** before the code exists: Opus when the work matches T3, otherwise Sonnet. Escalate to Opus when a Sonnet worker reports `blocked`, or fails the same finding twice.
- **Re-review rounds** continue the same reviewer. If rework moves the change into a higher tier, start a fresh reviewer at that tier on the full diff.
- **Keep score** of escaped defects in [`escaped-defects.md`](escaped-defects.md).

**Spawn prompts start with the same fixed text,** so parallel agents share the prompt cache. Put the parts that change last, and add no narration or reasoning:

```text
ROLE: <worker|reviewer>. Follow your agent instructions.
REPO: <absolute path of the main checkout>
WORKTREE: <path> (branch <branch>, base <base>)
ISSUE: FLOCK-<n>: <summary>
ACCEPTANCE CRITERIA:
<the issue's acceptance criteria, verbatim>
NOTES:
<only what isn't in the issue: e.g. "rework for round 2, findings in <file>">
```

**Read the agent's report, never its transcript.** Jira calls ask only for the fields you need; send routine transitions and comments to a `bookkeeper`.

## Blind review

1. **Build the packet** with the tool. Write the acceptance criteria verbatim to a file in the scratch directory (add the requirement and architecture sections the change touches below them), then run it from the worktree:

   ```sh
   node scripts/review-packet.mjs --base <base> --head <head> --ac-file <criteria.md> --out <packet.md> [--min-tier T2] [--findings-file <open-findings.md>]
   ```

   It writes the base, head and merge-base SHAs, the tier and why, the criteria, the changed-file list and the diff (excluding `docs/html` and `package-lock.json`), and prints the tier, the reviewer's model and effort, and the reasons. Use its tier unless you raise it with `--min-tier`; it never lowers one. See [`scripts/README.md`](../../scripts/README.md#review-packets-and-tier-selection).

2. **Spawn a fresh `reviewer`** with the packet path and the worktree, with `model` and `effort` set to the tier's. Give it nothing else: not the author's reasoning, not earlier reviews, not the conversation.
3. **Round 2 and later:** continue the same reviewer (`SendMessage`) with a delta packet (`--base <last reviewed SHA>`, `--findings-file <open findings>`, and `--tier-base <original base>`). Without `--tier-base` the tier is only that of the delta and the packet says so; with it the tier comes from the full change, so a small fix round can't lower it. If that tier is higher than the reviewer's, start a fresh reviewer at that tier.
4. Fix every finding that concerns the new work, and note in the PR any finding you reject, with the reason. File out-of-scope findings as FLOCK issues.

## Local builds for review

So the human can try a build before or without a deployment:

```sh
npm run build:checked:dev                 # leaves the QA-enabled dev build in dist/
npx vite preview --host 0.0.0.0 --port 4173
```

Give the human the `http://<LAN IP>:4173` address. Rendered, audio, touch and FPS checks need a real device; record them as pending until observed.

## Definition of Done

An issue PR is ready to merge into the epic branch when:

- Every acceptance criterion is met, or the issue comment explains a deviation and links a follow-up issue.
- New behaviour has tests covering happy, unhappy and degenerate paths per [`testing.md`](testing.md). Bug fixes have a regression test shown to fail for the bug's reason first.
- The PR description follows [`pr-descriptions.md`](pr-descriptions.md), including a diagram for code changes.
- A blind review signed off; in-scope findings are fixed and out-of-scope findings are filed as FLOCK issues.
- The full gate passes locally and CI is green.
- There are no architectural changes without recorded human approval (an accepted ADR or a Jira comment).
- `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md` or the matching `docs/systems/*.md` page is updated when behaviour or a contract changes. Changed published pages are listed on the epic's `[Human] Review and merge` task, and are republished with `npm run docs:publish` once the epic reaches `dev` (see `docs/AGENTS.md`). Phone smoke-check steps are added to `docs/DEVELOPMENT.md` when appearance, input or performance changes.
- `scripts/README.md` is updated for any new or changed tool.
- No lint, format or check is bypassed without an explaining comment.

The issue itself is **Done** only after the user accepts the deployed build.

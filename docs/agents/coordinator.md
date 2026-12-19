# Coordinator reference

Read by: the main session (the coordinator) and the `issue-driver`, when they spawn sub-agents, pick a review tier, set Jira status, deploy for acceptance or check the Definition of Done. The step-by-step flows are skills: `/work-issue`, `/blind-review`, `/epic-handoff` and `/session-handoff` (`.claude/skills/`). Workers and reviewers don't read this file: their instructions are in `.claude/agents/`.

## Who runs an issue

The coordinator picks the issue, asks the human for decisions and reports to them. It hands each picked issue to an `issue-driver`, which runs `/work-issue` steps 2 to 8 (start to deployed-for-acceptance, including every review round) and reports once in six short lines. The coordinator's context then holds one report per issue instead of every step. Where the rules below say "the coordinator" about building, reviewing, Jira, merging or deploying, the `issue-driver` does it for its issue. The coordinator runs the steps itself only when the driver can't be used, such as in a session started before `issue-driver.md` existed (new agent types load at session start).

When the driver reports `needs-human`, the coordinator asks the human and continues the same driver with `SendMessage` and the answer. Drivers for issues in different worktrees may run in parallel, each with its own `PREVIEW_PORT`.

**Driver spawn prompt** (fixed text first):

```text
ROLE: issue-driver. Follow your agent instructions.
REPO: C:\Users\novyd.CORSAIRONE\Projects\Flock
ISSUE: FLOCK-<n>
BASE: FLOCK-<epic>-<slug>
PREVIEW_PORT: <unique port>
HUMAN DECISIONS:
<decisions the human made for this issue, or none>
```

## Token and cache rules

Prompts are cached by exact prefix: everything up to the first changed token is reused, and everything after it is paid for again. So:

- **Never switch the main thread's model** (`/model`, or a different model for one step): the cache is per model, so the whole conversation is re-read at full price. Give the work to a sub-agent with the model it needs (`model` on the `Agent` call).
- **Keep always-loaded files stable.** `AGENTS.md` (which `CLAUDE.md` and `GEMINI.md` import), the folder `AGENTS.md` files, the agent definitions and the memory index are part of every prefix; an edit invalidates every session's cache. Batch changes to them into one PR.
- **Same prefix for every spawn.** Worker spawns start with the fixed text below; reviewer spawns use the fixed one-line form in `/blind-review`. The parts that change go last. Never add narration or reasoning to them.
- **Warm the cache before a fan-out.** When spawning several agents of the same type with the same prefix, start one, then the rest right after it has begun: the first writes the cache and the others read it.
- **Continue, don't restart.** Later review rounds and reworks go to the same reviewer or worker with `SendMessage`, whose context is already cached. Start fresh only to change tier or model.
- **Wait without polling.** Long gates, builds and deployments run in the background (`run_in_background`); you're notified when they end. Don't poll their output files or sleep. (An `issue-driver` is the exception: its reply is a hand-back, so it keeps making tool calls while children run; see "Wait for your children" in `issue-driver.md`.)
- **Read reports, not transcripts.** Agents reply in a fixed short form; never open their output files.
- **Pass files, don't retype.** Output tokens cost about five times as much as input, so never copy text you already have in a file:
  - Reviewers write their report to a file and reply with one line; the round is posted on the PR from that file.
  - A rework prompt is the fixed template in `/blind-review` step 4: the report path, "fix every finding; for any you reject, say why in the rework note", and the checks to run. It never copies findings.
  - The coordinator reads only the reviewer's one-line handback (SIGN-OFF, counts by severity, `Human: <h>`), and opens the report only when `Human` is above 0. The worker writes the rework note (`<scratch>/<n>-rework<r>.md`).
  - Codex and agy read git and GitHub themselves, as `ndhillonai`: Codex with `git` and its GitHub connector, agy with `git` and `gh`. Prompts to them give refs, commit ranges, PR numbers and file paths; never paste diffs, logs, file contents or PR comments.
  - `codex-worker` drives Codex only through the command in its definition, and `agy-reviewer` drives agy only through the `agy` skill's `agy-run.sh review --rules-file`, so neither builds its own flags or reads event logs.
- **Small reads and outputs.** Read only the lines you need (offset and limit, `grep -n`), run tools quietly, and ask Jira only for the fields you need (`responseFields`, `view: compact`). Routine Jira moves belong to the `issue-driver`; send one-off Jira and PR chores to a `bookkeeper`.
- **Terse agent-to-agent text.** Prompts, messages and reports between agents drop articles and filler.
- **Long sessions:** when the context grows large, write a `/session-handoff` and continue in a fresh session rather than dragging a huge context through every turn.

## Sub-agents

Use the project agent types in `.claude/agents/`. Each fixes its model, effort, tools and report format, so the spawn prompt carries only the issue.

| Agent | Use for | Model, effort |
| --- | --- | --- |
| `codex-worker` | building a T0–T2 issue, or its rework: Codex CLI writes the code | Haiku, `low` driving Codex `gpt-6.1-sol`, `medium` (`high` for tricky code) |
| `worker` | building a T3 issue, an escalation from `codex-worker`, or its rework | Sonnet, `high`; Opus, `high` for T3 work |
| `reviewer` | blind review rounds at T0–T2 | the review tier's model and effort (below) |
| `agy-reviewer` | blind review rounds at T3 | Haiku, `low` driving agy `gemini-4-neon-high` |
| `issue-driver` | one picked issue, start to deployed-for-acceptance (above and `/work-issue`) | Sonnet, `medium`; it spawns the workers and reviewers, and makes its issue's Jira moves itself |
| `bookkeeper` | one-off Jira and GitHub chores outside an issue's loop (epic hand-off ticket moves, bulk edits, links, PR comments, AC files); never routine status moves | Haiku, `medium` |

**Ceilings:** Claude Opus at `high`, Codex `gpt-6.1-sol` at `high`, agy `gemini-4-neon-high`. Never go above them without the human's approval. Haiku does bookkeeping, and as `codex-worker` and `agy-reviewer` it only relays to Codex or agy and verifies the result: it never writes code or review findings itself. Like `worker` and `reviewer`, neither pushes, opens PRs, deploys or changes Jira.

**Codex quota fallback.** Before each `codex-worker` spawn, read `rate_limits.primary` (`window_minutes: 300`) from the newest `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl` that has a non-null `primary`. If `used_percent` is over 95 and `resets_at` hasn't passed, spawn a `worker` on Sonnet instead and say so in the report. A Codex run already in progress may finish; if it fails on the limit, a `worker` picks up from the worktree as it is.

**Codex rework** continues the same Codex thread: put the `CODEX THREAD` from the `codex-worker` report in the rework spawn's NOTES as `CODEX THREAD: <id>`, or continue the same `codex-worker` with `SendMessage`.

**PR body:** on `STATUS: done` the worker writes `<scratch>/<n>-body.md` ([`pr-descriptions.md`](pr-descriptions.md)) and reports only its path; the coordinator or driver passes it to `gh pr create --body-file` unread. The AC file comes from the Jira issue through a `bookkeeper`, not typed by the coordinator.

**Tests:** when an issue needs tests, the coordinator writes the test spec (cases, inputs, expected outcomes, how each can fail) into the spawn prompt's NOTES, and `codex-worker` has Codex write the tests to it.

**User-facing text** (UI strings, tips, toasts, tooltips, store copy): the writers (`worker`, Codex) follow the `humanizer` skill's rules when they add or change it, the coordinator runs the skill as the final pass (`/work-issue` step 3), and the reviewer checks for its patterns. Codex and agy load the skill from `~/.agents/skills/humanizer/`; Claude sub-agents read its `SKILL.md`, since they have no Skill tool.

**Images and UI design** go to agy (`gemini-4-neon-medium`) through the user-level `agy` skill, not a project agent. **3D assets** may use the Blender MCP server (live Blender on port 9876, or background Blender for `.blend` files in `art/blender/`); see `docs/ASSETS.md`.

Commit your own edits in the worktree before spawning a worker into it: a worker may revert files it finds changed, and uncommitted edits would be lost.

**Spawn prompt** (fixed text first, so parallel agents share the prompt cache):

```text
ROLE: <codex-worker|worker|reviewer>. Follow your agent instructions.
REPO: C:\Users\novyd.CORSAIRONE\Projects\Flock
WORKTREE: <path> (branch <branch>, base <base>)
ISSUE: FLOCK-<n>: <summary>
ACCEPTANCE CRITERIA:
<the issue's acceptance criteria, verbatim>
NOTES:
SCRATCH: <dir for the PR body and reports>
FOOTER: <the attribution footer for the PR body; must contain "Generated with">
<only what isn't in the issue; for a rework, the template in /blind-review step 4>
```

## Model and effort by tier

Codex builds day-to-day work; Claude builds complex or architectural work, where a mistake is costly; agy reviews architectural and large changes. `scripts/review-packet.mjs` works the tier out from the diff (`git diff --numstat <base>...<head>`) and prints it; any match moves it up. `package-lock.json` and binary assets don't count toward line totals.

| Tier | When | Reviewer | Worker |
| --- | --- | --- | --- |
| **T0** docs | Only Markdown or non-executable config, up to 150 changed lines, and no path below | `reviewer`: Sonnet, `low` | `codex-worker`: Codex `low` (or do it yourself) |
| **T1** standard code | Any code under `src/` or `tests/`, or `docs/REQUIREMENTS.md`, up to 800 changed lines | `reviewer`: Sonnet, `medium` | `codex-worker`: Codex `medium` |
| **T2** high risk | Delivery and agent paths: `.github/workflows/**`, `scripts/deploy*`, `scripts/check-*`, `scripts/build-checked*`, `vite.config.js`, `package.json`, `AGENTS.md`, `.claude/**`, `.agents/**`, `docs/agents/**`; or 801–2000 changed lines | `reviewer`: Sonnet, `high` | `codex-worker`: Codex `high` |
| **T3** complex or architectural | The simulation/render contract or shared geometry (`src/world/world.js`, `src/simulation/simulation.js`, navigation), the saved profile or its migration (`src/progression/**`), `docs/ARCHITECTURE.md`, `docs/adr/**`, more than 20 code files, or more than 2000 changed lines | **`agy-reviewer`: Neon High** | **`worker`: Opus, `high`** |

- You may raise a tier (subtle timing, audio races, an issue marked high stakes) with `--min-tier`, but never lower it.
- **The worker is chosen from the issue** before the code exists: `worker` on Opus when the work matches T3, else `codex-worker`. Pass `CODEX EFFORT: <level>` in NOTES to override the tier's Codex effort. Escalate to `worker` (Sonnet) when a `codex-worker` comes back `blocked`, or fails the same finding twice, and to Opus when a Sonnet worker does the same. Pass `model: "opus"` on the spawn; the worker's frontmatter default stays Sonnet.
- **Re-review rounds** keep the reviewer's model and effort. If a delta moves the change up a tier, start a fresh reviewer at the new tier on the full diff.
- **Record the tier** (tier, model, effort) in each "Blind review, round N" comment, so an escaped defect can be traced to the tier that missed it.
- **Keep score:** when the local gate on a later commit, the human or a later PR finds a defect after sign-off, add a row to [`escaped-defects.md`](escaped-defects.md). If T0 or T1 let a real defect through, move that path pattern up a tier.

## AI review log

On an issue PR, post each step as a PR comment (`gh pr comment <n> --body-file <file>`) so the human can trace what reviewers required and what rework followed:

1. **Blind review, round N:** first line `**Blind review, round N:** tier T<k> (<model>, <effort>), commit <40-hex SHA>`, then every finding with its severity, `file:line` and suggested fix, and as the last line `**SIGN-OFF: yes**` or `**SIGN-OFF: no**`.
2. **Rework for round N:** the commits, what changed for each finding, and the reason for any finding rejected or filed as an issue.
3. **Final sign-off:** the last round's `SIGN-OFF: yes`, plus the local full gate result on the final commit (its SHA and test counts). GitHub CI is off, so this is the only build check.

Line-specific findings may also be posted as inline review comments with `gh api repos/{owner}/{repo}/pulls/<n>/comments`; start each with "AI reviewer" so reviewer comments are distinguishable from the author's. Comments post as the agent account. (`scripts/pr-flow.mjs` and `scripts/pr-review.mjs` will write these, FLOCK-93; until then post them by hand in exactly this shape.)

## When to open a PR

- **Human-reviewed** (epic → `dev`, `dev` → `main`): open only when everything is finished and signed off internally. The human may merge any open, non-draft PR at once, so never open one "to finish later".
- **AI-signed-off** (an issue PR into an epic branch): open as a **draft** once the code is ready, before the review; mark it ready only after sign-off, right before merging.

## Jira

- **Status:** In Progress when work starts. After the merge into the epic branch and the deployment to `/Flock/dev/`, **In Review** with the deployed URL, source SHA, run link and the device checks still pending. It stays In Review until the user accepts it; then **Done** with the acceptance quoted (who, when, which build). A rejection moves it back to In Progress with the findings. A redesign or change of approach during review moves it back to In Progress with a comment saying why; moderate rework keeps the status. **Blocked** with the question when stuck.
- **Transition ids:** Blocked 2, To Do 11, In Progress 21, In Review 31, Done 41.
- **Sprint:** add a started issue to the active sprint (`transitionJiraIssue` with `sprint`, board 2, or `editJiraIssue` on the sprint field).
- **Blocks links:** for `createJiraIssueLink` (type Blocks), `inwardIssue` is the blocker and `outwardIssue` the blocked issue. Check with JQL `issue in linkedIssues(X, "is blocked by")`; the MCP can't delete links, so get it right the first time.
- **Who calls Jira.** Reads that decide the next step (the pick query, one issue's fields) stay with the main session, with `responseFields`. An `issue-driver` makes its own issue's moves directly. A `bookkeeper` handles one-off chores (bulk edits, links, PR comments, AC files) given exact instructions; put any long text in a scratch file and pass its path. Creating an issue that needs judgement (title, labels, epic, links) stays with the main session or the driver, which also files its own follow-ups. A failed Jira call is reported but never blocks a merge.

## Deploy for acceptance

After an issue PR merges into the epic branch, deploy the epic branch to `/Flock/dev/` with Deploy Flock (`AGENTS.md`, "Deployment"), verify the live HTML and asset hashes against the checked build, then move the issue to In Review as above.

**Local builds for review**, so the human can try a build before or without a deployment:

```sh
npm run build:checked:dev                 # leaves the QA-enabled dev build in dist/
npx vite preview --host 0.0.0.0 --port <PREVIEW_PORT, default 4173>
```

Give the human the `http://<LAN IP>:<port>` address. Rendered, audio, touch and FPS checks need a real device; record them as pending until observed.

## Recurring mistakes

Every mistake found and fixed in code is recorded, so that one made a fourth time becomes a memory. A mistake is a blind-review finding fixed in a rework (not a nit), a gate failure the change caused, or a defect the human or a later PR found. Flaky reruns and rejected findings don't count.

- **Record** each one once its fix is committed, with a category that names the mistake, not the file (`per-frame-allocation`, `qa-leak-into-release`). The `issue-driver` records its issue's mistakes; the coordinator records defects the human reports. Tool: `node scripts/mistake-log.mjs add|list|remembered|lessons` (FLOCK-91). Until it lands, list them in the issue-driver report's `LESSONS` line and in the rework PR comment.
- **Remember.** When a category passes three occurrences, the coordinator writes a `feedback` memory with the rule that prevents it. Its **Why** gives the count and the PRs, its **How to apply** says what to check and when. Codex gets remembered rules through `scripts/codex-run.mjs` (FLOCK-92). The `issue-driver` doesn't write memories: it names the category in its report.
- **Recurs after its memory:** strengthen the memory and the rule. A lesson that applies to every Codex run for good can move into [`codex-rules.md`](codex-rules.md) in a reviewed PR.
- A defect found after sign-off also gets an [`escaped-defects.md`](escaped-defects.md) row.

## Definition of Done

An issue PR is ready to merge into the epic branch when:

- Every acceptance criterion is met, or the issue comment explains a deviation and links a follow-up issue.
- New behaviour has tests covering happy, unhappy and degenerate paths per [`testing.md`](testing.md). Bug fixes have a regression test shown to fail for the bug's reason first.
- The PR description follows [`pr-descriptions.md`](pr-descriptions.md), including a diagram for code changes.
- New or changed user-facing text has been through the `humanizer` skill.
- A blind review signed off; in-scope findings are fixed, rejected ones explained, and out-of-scope findings filed as FLOCK issues.
- The full gate passes locally on the final commit, and its result is posted on the PR.
- There are no architectural changes without recorded human approval (an accepted ADR or a Jira comment).
- `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md` or the matching `docs/systems/*.md` page is updated when behaviour or a contract changes. Changed published pages are listed on the epic's `[Human] Review and merge` task, and are republished with `npm run docs:publish` once the epic reaches `dev` (see `docs/AGENTS.md`). Phone smoke-check steps are added to `docs/DEVELOPMENT.md` when appearance, input or performance changes.
- `scripts/README.md` is updated for any new or changed tool.
- Every mistake fixed along the way is recorded ("Recurring mistakes").
- No lint, format or check is bypassed without an explaining comment.

The issue itself is **Done** only after the user accepts the deployed build.

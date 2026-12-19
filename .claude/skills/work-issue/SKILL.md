---
name: work-issue
description: Pick, start, build, review, merge, deploy for acceptance and close one FLOCK Jira issue (the coordinator's step-by-step flow). Use when picking the next issue or working a named one.
---

# Work an issue

Reference for the rules behind these steps (sub-agents, tiers, Jira status, Definition of Done): `docs/agents/coordinator.md`. Branch rules: `docs/agents/git-workflow.md`.

**Who does what.** The coordinator does step 1, then spawns an `issue-driver` with the "Driver spawn prompt" in `docs/agents/coordinator.md` ("Who runs an issue") and waits for its six-line report, then writes a memory for any mistake category past three occurrences ("Recurring mistakes"). The driver runs steps 2 to 8, or 9 when stuck, and makes every Jira write for its issue itself. On `needs-human`, ask the human and continue the same driver with `SendMessage`. The coordinator runs steps 2 to 9 itself only when the driver can't be used. Step 10 (acceptance) is always the coordinator's, after the user replies.

1. **Pick.** JQL: `project = FLOCK AND issuetype != Epic AND labels = ai AND status = "To Do" ORDER BY priority DESC, Rank ASC`. Take the first issue whose "is blocked by" links are all merged into your base ("Blockers must be in your branch" in `docs/agents/git-workflow.md`). Never pick `human` issues, or another epic's issue while an epic → `dev` PR is open and unmerged. An issue In Progress with a merged PR moves to In Review once deployed.
2. **Start.** Add it to the active sprint (board 2) and move it to **In Progress**. Make sure the epic branch exists and is current (`docs/agents/git-workflow.md`), then make the worktree as that page shows (`node scripts/worktree-new.mjs` once FLOCK-95 lands).
3. **Build.** Spawn a `codex-worker` (T0–T2) or a `worker` (T3, escalations; see "Model and effort by tier") with the fixed prompt in `docs/agents/coordinator.md` ("Spawn prompt"), or do it yourself if it's tiny. Only what the acceptance criteria ask; the Definition of Done applies. NOTES carry `SCRATCH: <dir>` and `FOOTER: <attribution footer>`. On `STATUS: done` the worker has written the PR body to `<scratch>/<n>-body.md` and reports its path (`BODY:`); don't read or retype it.
   **User-facing text:** if the build or a rework adds or changes text players read, run the `humanizer` skill on it, keep meaning and placeholders, re-run the focused tests and commit, before the draft opens or the round is re-reviewed.
4. **Open the draft** once the focused checks pass. A `bookkeeper` writes the AC file `<scratch>/<n>-ac.md` from the Jira issue. Push the branch and open the draft into the epic branch:
   `gh pr create --draft --base FLOCK-<epic>-<slug> --title "FLOCK-<n>: …" --body-file <scratch>/<n>-body.md`.
   Comment the PR link on the Jira issue with a 2–4 line summary (a failed Jira call is reported but never blocks the merge).
5. **Review.** Run `/blind-review`, in parallel with the full gate in the background (`AGENTS.md`, "Commands"). Fix in-scope findings; out-of-scope ones become FLOCK issues.
6. **Merge.** Only when the last round is `SIGN-OFF: yes` on the head commit, the local full gate passes on that commit (GitHub CI is off; the gate is the check of record): post the final sign-off comment with the gate result (commit SHA, test counts), then `gh pr ready <n>` and `gh pr merge <n> --merge`. Never into `dev`, `main` or `gh-pages`. (`scripts/pr-flow.mjs finish` does this once FLOCK-93 lands.)
7. **Deploy for acceptance.** Deploy the epic branch to `/Flock/dev/` with Deploy Flock (`gh workflow run deploy-pages.yml --ref FLOCK-<epic>-<slug> -f environment=dev`, then `gh run watch`), verify the live HTML and asset hashes against the checked build, and move the issue to **In Review** with the deployed URL, source SHA, run link and the device checks still pending.
8. **Clean up.** Remove the worktree (`git worktree remove .worktrees/<branch>`, then `git worktree prune`).
9. **Stuck** (missing access, a human decision): move the issue to **Blocked** and comment the reason and the question.
10. **Accept.** When the user accepts the deployed behaviour, move the issue to **Done** and quote the acceptance (who, when, which build). If the user rejects it, move it back to **In Progress** with their findings and start again at step 3 on a new branch.

## Before pushing more work to an open PR

- Check its state first (`gh pr view <n>`). If it's merged, put the work on a new branch from the epic branch, with the same key if in scope, else a new issue.
- A human-reviewed PR, or an AI-signed-off PR already marked ready: convert it to a draft (`gh pr ready <n> --undo`) and say why on the PR and the issue. Pushing to the draft as you go is fine. Mark it ready only once the new work is tested and blind-reviewed.
- An AI sign-off that can't be reached (reviewer and author disagree, a decision is needed): leave the draft, say why on the PR, and ask the human.

---
name: session-handoff
description: Write a handoff file for the current session so a new session can rebuild just enough context to continue (goal, state, decisions, next step). Use when the user asks for a handoff, before ending a long session, or when the context is nearly full.
---

# Session handoff

Goal: a new session reads one short file (aim for under 1,500 words) and can continue with no re-discovery. Write facts and pointers, not narration. Link to files, PRs and tickets instead of copying their content.

1. **Gather the state mechanically** (one call, no exploring). Once FLOCK-94 lands: `node scripts/session-state.mjs --repo <main checkout>`. Until then, run these and paste the output: `git worktree list`, `git -C <each worktree> status --short --branch`, `gh pr list --author @me --state open`, and the local preview servers you started.
2. **Check Jira** for the issues this session touched, asking only for `status` and `summary` (`responseFields`).
3. **Write** `.handoffs/<YYYY-MM-DD>-<topic>.md` in the main checkout (git-ignored), with these sections:

   ```markdown
   # Handoff: <topic> (<date>)

   ## Goal
   <the user's current request, in their words where it matters, and the standing instructions it runs under>

   ## Done this session
   - <outcome, with PR / ticket / commit links>

   ## In flight
   - <branch / worktree / PR, state, what's left on it; background jobs and what each waits for>

   ## Decisions (human-made, keep)
   - <decision, and where it's recorded (ticket comment, ADR, REQUIREMENTS section, memory)>

   ## Gotchas learned
   - <non-obvious facts that cost time: a tool quirk, a flaky step, a wrong assumption to avoid>

   ## Next step
   <the single next action, with the exact command or skill to run>

   ## Read first
   - <the 2–5 files or links the next session should open, most important first>

   ## Repo state
   <the output of step 1, pasted as is>
   ```

4. **Never include secrets** (tokens, passwords, env values, keys). **Leave out** what the repo, `AGENTS.md`, the skills or memory already hold, full diffs and logs, and your reasoning. Quote error text only when the next step depends on it.
5. **Tell the user** the file's path, and that a new session starts with: `Read .handoffs/<file> and continue from "Next step".`

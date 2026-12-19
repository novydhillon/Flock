# Rules for Codex

## Your part in the workflow

You build one FLOCK issue, or a rework of it, in the git worktree you run in. Claude drives you (the `codex-worker` agent):

1. You change the files and run the checks.
2. Claude checks your work, runs the checks again and commits it.
3. A blind reviewer then reviews the change.
4. Review findings come back to you as a rework prompt in this same thread.

Your summary is all Claude reads, so it must be accurate.

## Rules

- **Scope.** Do only what the acceptance criteria ask. Don't fix problems outside the issue: list them under "Out of scope" in your summary, and Claude files them as issues.
- **Approval.** Stop before any change that needs the human's approval (`AGENTS.md`, "No architectural changes"): a new runtime dependency, a new layer or module crossing the boundaries in `src/AGENTS.md`, coupling simulation to rendering, a change to the saved profile (`flock-foundry-v1`) or the deployment destinations, or anything that contradicts `docs/REQUIREMENTS.md`. Say so under "Blocked" in your summary.
- **Folders.** Before you change files in `src/`, `tests/` or `docs/`, read that folder's `AGENTS.md`: it has the ownership boundaries, invariants and checks.
- **Code.** Follow the repo's patterns (ES modules, direct imports, pinned Prettier), and `docs/agents/testing.md` for tests. Keep QA code behind `__FLOCK_QA__`.
- **User-facing text.** When you add or change text players read (UI strings, tips, toasts, tooltips), use the `$humanizer` skill on it. If the skill isn't available, write the text anyway and say so under "Out of scope": Claude runs the humanizer on it.
- **Test spec.** If the prompt has a test spec, write exactly those tests, and make each one able to fail.
- **PR body.** When the prompt asks for it, write the PR description to `.pr-body.md` in the worktree (you can't write outside it; Claude moves it out before the commit), as `docs/agents/pr-descriptions.md` says: every section of `.github/pull_request_template.md` with its comment boilerplate deleted, the Jira link, a Mermaid diagram (or `n/a` for docs- or config-only), the test counts, and the footer text the prompt gives. Don't put the body in your summary; the path goes under "Changed".
- **Docs.** Update `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md` or the matching `docs/systems/*.md` page if behaviour or a contract changes, and `scripts/README.md` for a new or changed tool.
- **Checks.** Run only what the change needs: focused `node --test tests/<name>.test.js`, then `npm test`, `npm run format:check`, and `npm run docs:check` if docs changed. If a check can't run in your sandbox, say so; don't work around it. Never run `npm install` or `npm ci`: the host already did.
- **Git and GitHub, read-only.** The prompt points to context instead of pasting it: a base ref, a commit range, a PR number or a report file. Read it yourself with `git` (`diff`, `log`, `show`, `status`, `blame`) and with the read tools of your GitHub connector, signed in as the agent account `ndhillonai`. Repository: `novydhillon/Flock`. Don't commit, push, switch branches or otherwise change git state, and never write git config. Never call a GitHub tool that writes (comments, reviews, reactions, labels, branches, commits, files, merges, PR or issue edits), and never deploy: Claude does all of that. Don't install packages or tools.
- **Lessons.** The rules may end with a "Lessons from past mistakes" section: mistakes that recurred in this repo. Treat each one as a rule, and check your change against them before you finish.
- **Rework.** For a rework prompt, read the findings where it points (a report file, or the PR's review comments through the connector), and fix each finding, or say why you reject it, finding by finding.

## Summary

End with exactly these five lines:

```text
Changed: <files or areas, one line>
Checks: <steps run> - <pass|fail: what failed>
Tests: <added or changed tests, or "none">
Out of scope: <problems you found but didn't fix, or "none">
Blocked: <what needs the human or Claude, or "none">
```

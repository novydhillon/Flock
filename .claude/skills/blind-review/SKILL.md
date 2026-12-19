---
name: blind-review
description: Run a blind review round on a FLOCK PR (packet, reviewer spawn at the right tier, delta rounds) and log it on the PR. Use for every review round before a merge.
---

# Blind review

1. **Packet.** Write the acceptance criteria verbatim to `<scratch>/<n>-ac.md` (add the requirement and architecture sections the change touches below them), then run, from the worktree:
   `node scripts/review-packet.mjs --base origin/<epic branch> --head HEAD --ac-file <scratch>/<n>-ac.md --out <scratch>/<n>-r1.md [--min-tier T<n>]`.
   It holds only the diff (no `docs/html` or `package-lock.json`), the AC and the sections given, and prints the tier, the reviewer's model and effort and the reasons. Use its tier unless you raise it; never lower it. See `scripts/README.md` ("Review packets and tier selection").
2. **Spawn** a fresh reviewer in the background: at T0–T2 a `reviewer` with `model` and `effort` from the tier; at T3 an `agy-reviewer` (its model is fixed). The prompt is only:

   ```text
   Blind review. Packet: <packet path>. Report file: <packet path>.report.md. Worktree: <path>. Tier T<n>. Return findings + SIGN-OFF verdict per your format. Terse.
   ```

   Never pass the author's reasoning, earlier reviews or the conversation.
3. **Log the round** from the report file. The reviewer replies with one line (sign-off, finding counts by severity and `Human: <h>`), so don't retype its findings. Don't open the report unless `Human` is above 0 (those findings need the human's call: ask before reworking). Post it as the "Blind review, round N" comment in the shape `docs/agents/coordinator.md` ("AI review log") gives: write a header line (`**Blind review, round N:** tier T<k> (<model>, <effort>), commit <40-hex SHA>`) to a file, append the report file, and run `gh pr comment <n> --body-file <file>`. A `SIGN-OFF: yes` with any finding that isn't a nit is a contradiction: treat it as `no`. (`scripts/pr-flow.mjs log-round` does this once FLOCK-93 lands.)
4. **Rework.** Send the worker only the fixed template, with no findings retyped (a one-line fix you make yourself needs no worker):

   ```text
   Rework round <N>. Report: <packet path>.report.md. Fix every finding; for any you reject, say why in the rework note. Write the note to <scratch>/<n>-rework<N>.md (per finding: `fixed by <sha> (<blocker|should-fix|nit>)`, `rejected: <why>` or `out of scope: <title>`). Run: <the focused checks>. Commit.
   ```

   The worker reads the report and writes the note. Then push and post it as the "Rework for round N" comment (`gh pr comment <n> --body-file <note>`, with a header line). Read the note, not the report: file a FLOCK issue for each `out of scope` line, record each fixed non-nit finding as a mistake ("Recurring mistakes" in `docs/agents/coordinator.md`), and if the note rejects a finding the reviewer repeats in the next round, treat it as a disagreement (after two rounds, ask the human).
5. **Next round.** Build the delta packet: `node scripts/review-packet.mjs --base <last reviewed SHA> --head HEAD --tier-base origin/<epic branch> --ac-file <ac> --findings-file <last report file> --out <scratch>/<n>-r<N+1>.md`. With `--tier-base` the tier comes from the full change, so a small fix round can't lower it. **Continue the same reviewer** with `SendMessage`, so its context stays cached, using the same one-line form with the delta packet and a new report file. If the tier is higher than the reviewer's, start a fresh reviewer at the new tier on the full diff instead.
6. Repeat until `SIGN-OFF: yes` on the head commit, then go back to `/work-issue` step 6.

Rules behind this (tiers, inline comments, escaped defects): `docs/agents/coordinator.md`.

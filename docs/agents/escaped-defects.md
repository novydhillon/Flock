# Escaped defects by review tier

Read by: the coordinator, when a defect turns up in a PR after its blind review signed it off, and at each tier review (tiers in [`coordinator.md`](coordinator.md), "Model and effort by tier").

An **escaped defect** is a real problem in a signed-off PR that a later local gate, the human, a device check or a later PR found. Nits and style don't count. Rendered or device-only defects count too: note that headless review couldn't have seen them, so the fix is a smoke-check step rather than a tier change. Add one row per defect, newest last. Take the tier, model and effort from the PR's "Blind review, round N" comment.

| Date | PR | Tier | Reviewer (model, effort) | Found by | Defect | Path pattern | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| YYYY-MM-DD | #n (FLOCK-n) | T0–T3 | e.g. Sonnet, `medium` | gate / human / device / PR #n | one line: what went wrong | the path or glob it lives in | e.g. moved `src/audio/**` to T2 / none: tier was right / follow-up FLOCK-n |

## Tier review

After the first completed epic, and then every few epics, answer these, record the decision as a Jira comment, and update `coordinator.md`:

1. **Escapes per tier:** how many, and how many reviews each tier ran (count the review-log comments).
2. **Under-tiered paths:** for each T0 or T1 escape, should its path pattern move up a tier?
3. **Over-tiered work:** did T2 or T3 reviews find blockers a lower tier would have missed? If not, consider moving some patterns down.
4. **Thresholds:** do the 150, 800 and 2000 line limits and the 20-file limit still fit?

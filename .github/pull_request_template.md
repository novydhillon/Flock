## Jira

FLOCK-<n>: <!-- issue summary --> — https://novyd.atlassian.net/browse/FLOCK-<n>

## Summary

<!-- 1–3 bullets: what changed and why, in plain language. A reviewer should get the PR from this and the diagram alone. -->

-

## Diagram

<!-- Required unless the PR is docs- or config-only (then write "n/a").
     Small or contained change: a Mermaid diagram of the flow, before/after or key code change.
     Large or cross-system change: a PR Lens diagram attached with `gh --attach`, never `canvas push`.
     See docs/agents/pr-descriptions.md. -->

## Changes

<!-- Group by category (Gameplay, Rendering, Audio, UI, Bug fixes, Refactoring, Tests, Docs, Tooling). Start each bullet with a **bold title** saying what it does for the player or developer, then one line of what and why.
     Note any acceptance criterion not met and the follow-up issue that covers it. -->

### <Category>
- **<Title>**: <what and why>

## Requirements and contracts touched

<!-- Sections of docs/REQUIREMENTS.md, docs/ARCHITECTURE.md or docs/systems/*.md. Write "None" if behaviour is unchanged. -->

## Test evidence

<!-- Test counts (e.g. "412/412 pass") and the full gate result. Deployed /Flock/dev/ URL and source SHA if deployed.
     Visual changes: before/after screenshots or a recording from a real browser or device.
     Bug fix: the regression test failing before the fix (showing the wrong result) and passing after it. -->

- [ ] Bug fix only: regression test failed for the bug's reason before the fix and passes, unchanged, after it

## Device checks still pending

<!-- Rendered appearance, animation, audio, touch and phone FPS checks that headless tests can't show, or "none". -->

## Checklist (Definition of Done)

- [ ] Diagram included (Mermaid or PR Lens) for any code change
- [ ] Acceptance criteria met (or deviations explained, with follow-up issues linked)
- [ ] Tests cover happy, unhappy and degenerate paths; substitutes only at browser boundaries
- [ ] Blind review done and logged as PR comments: in-scope findings fixed, rejected findings explained, out-of-scope findings filed as FLOCK issues
- [ ] Full gate passes locally (`format:check`, `build:checked:production`, `build:checked:dev`) on the final commit (result posted on the PR)
- [ ] Simulation stays independent of rendering; QA code excluded from the release build
- [ ] Saved profile unchanged, or migrated with tests
- [ ] No architectural changes, or human approval (ADR or Jira comment) linked
- [ ] Requirements, architecture or system docs updated if behaviour or a contract changed
- [ ] `scripts/README.md` updated for new or changed tools
- [ ] New work found along the way filed as FLOCK issues with Blocks links, not added here

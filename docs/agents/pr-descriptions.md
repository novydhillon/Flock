# Pull request descriptions

Read by: the coordinator, or whoever opens the PR. `AGENTS.md` and `.github/pull_request_template.md` point here.

A reviewer should understand the PR in under a minute from the summary, the diagram and the bold titles alone. Fill in every section of `.github/pull_request_template.md` and delete its comment boilerplate. Write in English.

- **Summary:** 1–3 bullets on what changed and why.
- **Changes:** group them by category. Start each bullet with a **bold title** saying what it does for the player or developer. Name each change, never "various improvements". Skip formatting-only changes. Synthesise the commit messages rather than pasting them.
- **Test evidence:** test counts (e.g. "412/412 pass"), the full gate result, and the deployed `/Flock/dev/` URL and source SHA when deployed. For an issue PR, the review rounds and rework live in the PR comments (see "AI review log" in [`coordinator.md`](coordinator.md)), not in the description. For visual changes, add before/after screenshots or a short recording from a real browser or device; never mock up or invent evidence, and list the device checks still pending.
- **Diagram:** every PR that changes code has one. Docs- or config-only PRs may skip it.

  | Change | Tool | Diagram |
  | --- | --- | --- |
  | Small or contained: one system, a single flow, a bug fix, roughly ≤ 300 changed lines | **Mermaid** in the PR body | Bug fix: before/after sequence. Feature: flowchart of the new path (input → simulation → events → render/audio). Refactor: before/after subgraphs |
  | Large or complex: several systems, a new subsystem, the simulation/render contract, the saved profile, or the asset pipeline | **PR Lens** (`pr-lens` skill) | Architecture, data-flow or data-model view. Add Mermaid only if it says something PR Lens doesn't |

- **Mermaid rules (GitHub's renderer is strict):**
  - Node and subgraph IDs are plain alphanumerics with no leading digit, and labels go in `["…"]` (e.g. `Sim["simulation.js step"]`). Quote any label containing spaces, colons, parentheses or pipes.
  - Keep each diagram to about 15 nodes and use at most 3 diagrams.
  - Colours: green `#22c55e` new or fixed, red `#ef4444` removed or broken, amber `#f59e0b` changed.
- **PR Lens:** attach the rendered SVG with `gh pr create|edit|comment --attach`. **Never run `canvas push`**: it publishes the diagram behind a public link. Don't use `analyze` either; write the diagram file yourself.

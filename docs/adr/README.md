# Architecture decision records

An ADR records one significant decision: the context, the options considered, the choice and how to reverse it. Write one before any change that `AGENTS.md` calls architectural (new layers or cross-boundary modules, new runtime dependencies, simulation/render coupling, saved-profile changes, deployment destinations).

- Name files `NNNN-short-title.md`, numbered in order. Never renumber or delete one; supersede it with a new ADR and mark the old one **Superseded by NNNN**.
- Status is **Proposed** until the human approves it in the PR or on the Jira issue, then **Accepted** (with the date and who approved), **Rejected** or **Superseded**.
- ADRs are review tier T3 when they change runtime architecture.

## Template

```markdown
# ADR NNNN: <title>

- **Status:** Proposed — needs human approval
- **Issue:** FLOCK-<n>
- **Date:** YYYY-MM-DD

## Context
## Options considered
## Decision
## Consequences
## How to reverse it
```

## Index

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-static-threejs-and-simulation-render-split.md) | Static Three.js game with a renderer-independent simulation | Accepted (records existing practice) |
| [0002](0002-jira-tracking-and-agent-process.md) | Jira tracking, shell git and the epic branch workflow | Proposed |
| [0003](0003-webgpu-renderer-and-tsl.md) | WebGPU renderer with WebGL 2 fallback and TSL shaders | Accepted |
| [0005](0005-skinned-instanced-livestock.md) | Skinned, instanced animation for livestock and wildlife | Accepted |

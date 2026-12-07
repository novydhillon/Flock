# Continuous integration and deployment workflows

Read by: anyone changing `.github/workflows/`, debugging a red check, or deploying. Rules for when to deploy are in the root [`AGENTS.md`](../AGENTS.md) ("Deployment"); this page says what each workflow does.

## Workflows

| Workflow file | Name in GitHub | Trigger | What it does |
| --- | --- | --- | --- |
| `deploy-dev2.yml` | Flock 3D — checks and standalone build | Push to any branch except `gh-pages`, unless only tracker files changed; manual | `npm ci`, then `scripts/build-checked.mjs` with `production` on `main` and `dev` elsewhere (docs check, tests, builds and mode checks). Uploads the built game as an artifact. **This is the game's CI check**; the name is historical |
| `tracker-checks.yml` | Flock tracker - checks and standalone build | Push touching tracker files; manual | `npm run build:checked:tracker` for the standalone `tracker/` site |
| `deploy-pages.yml` | Deploy Flock | Manual only (`environment`: `dev`, `dev_performance` or `production`) | Validates the destination against the branch (`scripts/check-deploy-target.cjs`), runs the checked build, publishes to `gh-pages` and verifies the live hashes. Production needs `main` and `confirm_production=deploy-production` |
| `deploy-tracker.yml` | Deploy Flock tracker | Manual only | Publishes the tracker site to `/Flock/tracker/` |
| `deploy-dev.yml` | Flock • check development game | PRs into `main`; manual. Its push trigger names `dev/flock-game`, which was renamed to `dev` on 7 December 2026, so it no longer fires | **Legacy.** Checks the old `flock/dev/` layout, which no longer exists, so it is deliberately not pointed at `dev`. Deletion is FLOCK-44 |

## Using them from the command line

```sh
gh run list --branch <branch> --limit 5          # did CI run on my push?
gh pr checks <n>                                  # checks on a PR's head commit
gh run view <run-id> --log-failed                 # the failing step's log
gh workflow run deploy-pages.yml --ref <branch> -f environment=dev
gh run watch <run-id>                             # follow a deployment
```

CI runs on **push**, not on `pull_request`, so a PR shows the checks of its head commit's push. Push before asking for checks.

## Reproducing CI locally

Run the same entry points CI uses: `npm run build:checked:dev` (or `:production` on `main`) for the game and `npm run build:checked:tracker` for the tracker. A stale `docs/html` fails both; run `npm run docs:build` after editing generated-page Markdown.

## Changing a workflow

Workflow changes are review tier **T2** (`docs/agents/coordinator.md`). Keep Actions YAML as orchestration over scripts in `scripts/`, keep `permissions` minimal, and never weaken the destination or production guards in `deploy-pages.yml`.

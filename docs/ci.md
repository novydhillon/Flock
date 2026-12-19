# Continuous integration and deployment workflows

Read by: anyone changing `.github/workflows/` or deploying. Rules for when to deploy are in the root [`AGENTS.md`](../AGENTS.md) ("Deployment"); this page says what each workflow does.

## Workflows

| Workflow file | Name in GitHub | Trigger | What it does |
| --- | --- | --- | --- |
| `deploy-dev2.yml` | Flock 3D — checks and standalone build | **Disabled** since 18 December 2026 (was: push to any branch except `gh-pages`, manual) | `npm ci`, then `scripts/build-checked.mjs` with `production` on `main` and `dev` elsewhere (docs check, tests, builds and mode checks). Uploads the built game as an artifact. Was the game's CI check; the name is historical |
| `deploy-pages.yml` | Deploy Flock | Manual only (`environment`: `dev`, `dev_performance` or `production`) | Validates the destination against the branch and that the `PAGES_DEPLOY_TOKEN` secret (a fine-grained token with Contents read/write on this repo) is set (`scripts/check-deploy-target.cjs`), runs the checked build, publishes to `gh-pages` and verifies the live hashes. Production needs `main` and `confirm_production=deploy-production` |

## Using them from the command line

```sh
gh workflow list --all                            # which workflows are enabled
gh workflow run deploy-pages.yml --ref <branch> -f environment=dev
gh run watch <run-id>                             # follow a deployment
```

## Local verification instead of CI — 18 December 2026

The owner turned off the push-triggered workflows to save GitHub Actions minutes: `deploy-dev2.yml` (the game's checks), `tracker-checks.yml` and the legacy `deploy-dev.yml` are disabled on github.com, so pushes and PRs show no checks. Deploy Flock (manual) and GitHub's Pages publishing stay enabled.

Verify every change locally instead. The full gate (`npm run format:check && npm run build:checked:production && npm run build:checked:dev`) runs the same entry points the checks workflow ran: docs check, tests, both builds and their mode checks. Run it on a PR's final commit before merging and post the result (commit SHA, test counts) on the PR; that is the check of record.

To turn the checks back on, the owner runs `gh workflow enable deploy-dev2.yml` (and `tracker-checks.yml` if the tracker comes back). Keep this page and `AGENTS.md` in step when that happens.

## Changing a workflow

Workflow changes are review tier **T2** (`docs/agents/coordinator.md`). Keep Actions YAML as orchestration over scripts in `scripts/`, keep `permissions` minimal, and never weaken the destination or production guards in `deploy-pages.yml`.

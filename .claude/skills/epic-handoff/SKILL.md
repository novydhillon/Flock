---
name: epic-handoff
description: Hand a finished FLOCK epic to the human - sync dev, run the gate, open the epic → dev PR, deploy and serve a local build, and update the [Human] review ticket. Use once every other child of the epic is merged into the epic branch.
---

# Epic → dev hand-off

1. **Ready?** Every child issue except the `[Human] Review and merge …` task is merged into the epic branch (earlier only with the human's OK).
2. **Sync.** In a worktree on the epic branch, merge `origin/dev` into it. A clean merge may be pushed with `ALLOW_PROTECTED_BRANCH=<epic branch>`; a conflict needs a PR instead (`docs/agents/git-workflow.md`).
3. **Gate.** Run the full gate (`AGENTS.md`, "Commands") on the epic head, in a worktree checked out with `-c core.autocrlf=false`.
4. **Deploy.** Deploy the epic branch to `/Flock/dev/` with Deploy Flock (`gh workflow run deploy-pages.yml --ref <epic branch> -f environment=dev`, `gh run watch`) and verify the live HTML and asset hashes against the checked build.
5. **Local build.** In a detached worktree of `origin/<epic branch>`: `npm ci`, `npm run build:checked:dev`, then serve it with `npx vite preview --host 0.0.0.0 --port 4173` in the background, and note the `http://<LAN IP>:4173` address. Stop it when the human asks or the epic is merged. (Once the native-wrapper epic lands, also build the debug APK and run the Android smoke test.)
6. **Docs.** List the published pages the epic changed (`docs/AGENTS.md`): they're republished with `npm run docs:publish` once the epic reaches `dev`.
7. **Open the PR** (human-reviewed, so not a draft), with the body per `docs/agents/pr-descriptions.md`: what's in it, the decisions the human must make, the child PRs and their review rounds, rejected findings, follow-ups, the deployed URL and the device checks still pending. `gh pr create --base dev --head <epic branch> --body-file <f>`.
8. **Ticket.** On the `[Human] Review and merge FLOCK-<n> epic branch into dev` task, a `bookkeeper` comments the PR link, the deployed and local addresses, the changed published pages and the manual device checklist (from a scratch file), moves it to **In Review**, and comments the PR on the epic too.
9. **Stop** (one epic at a time). Redeploy and re-serve after any later change to the epic branch.

# ADR 0004: Native app wrappers for Android and iOS

- **Status:** Accepted — approved by the project owner on 2026-12-18 (FLOCK-109)
- **Issue:** FLOCK-108 (epic FLOCK-89)
- **Date:** 2026-12-18

## Context

Flock is a static web game: Vite builds `dist/`, and GitHub Pages serves it. The human wants it on Android, iOS and the web (Chrome and Edge on Windows). The browser stays the main way to play on every platform. A native app is added on top, Android first, so it can be tested in the Android Emulator or BlueStacks, and iOS later, once the human has a Mac with Xcode. Rendering moves to `WebGPURenderer` with a WebGL 2 fallback (ADR 0003).

## Options considered

1. **Web and PWA only.** No app projects to maintain. But no store listing, and iOS home-screen web apps have tighter storage and audio limits.
2. **Trusted Web Activity (Android).** Thin, and runs the installed Chrome. Android only, needs the site online and a verified domain, and doesn't help iOS.
3. **A native WebView shell around `dist/`, using Capacitor.** One shell tool for Android and iOS, the game files bundled in the app so it works offline, and the same `dist/` as the web build. Adds a build-time toolchain.
4. **A native engine port** (Unity, Godot). A rewrite of the game. Rejected.

## Decision

Option 3: wrap the existing release `dist/` in a Capacitor shell. Android first; iOS when the human provides the hardware (FLOCK-113).

- **One source.** The same source and the same release build serve the web and the apps. The GitHub Pages build stays the primary target; the apps never get features the web build lacks. Platform differences are handled without separate builds: safe areas in the web code with feature checks, and the back button by the shell (below).
- **Dependencies.** `@capacitor/cli`, `@capacitor/core` and `@capacitor/android` (later `@capacitor/ios`) are pinned in the root `package.json` as development dependencies, like the rest of it. The platform packages supply the native shell that Gradle (later Xcode) builds from `node_modules/`; none of them is imported by the game's JavaScript or bundled into `dist/`. A Capacitor plugin imported by the game would be a new runtime dependency needing its own approval.
- **Layout.** `capacitor.config.json` at the root, and the generated native projects in `android/` (later `ios/`), committed so builds are reproducible. Gradle and Xcode outputs, and the synced copy of `dist/` inside them (`android/app/src/main/assets/public/`, later `ios/App/App/public/`), are gitignored, so no built bundle, and never a development or QA build, is committed.
- **Build.** A tool (`scripts/build-android.mjs`, FLOCK-110) runs the checked release build, syncs `dist/` into the Android project and builds a debug APK. A smoke test (`scripts/android-smoke.mjs`, FLOCK-111) installs it on a running emulator or BlueStacks, starts it, and checks that the game loaded. Both are documented in `scripts/README.md`. CI doesn't build the apps yet.
- **Graphics.** The app uses the system WebView: Android System WebView (Chromium) and `WKWebView` on iOS. `WebGPURenderer` picks WebGPU where the WebView has it and WebGL 2 otherwise (ADR 0003's platform matrix).
- **Orientation and screen.** The app locks to landscape, which matches F-UI-019. It runs edge to edge, and the existing safe-area handling (`env(safe-area-inset-*)`) keeps the HUD clear of notches and gesture bars. During play the Android back button must pause rather than close the app: a small back-press handler in the shell's `MainActivity` forwards it to the page as an `Escape` key press, which already opens the pause menu (`src/app/main.js`), so the game's JavaScript still imports nothing from Capacitor. On other screens it behaves as Android's default.
- **Saved progress.** The WebView's `localStorage` keeps the profile under `flock-foundry-v1`, unchanged, with no migration. Progress doesn't carry over between the browser and the app on the same device; that's acceptable for now, and syncing would be a separate decision.
- **QA.** The apps bundle the release build, so QA code stays out, and `scripts/check-build-mode.mjs release` runs on `dist/` before the sync.
- **Human decisions, later.** App id, icons and splash art, signing keys, and store publishing (Google Play, the App Store) are the human's decisions, each with its own `[Human]` issue. No agent signs or publishes an app.

## Consequences

- Building the Android app needs the Android SDK and a JDK on the machine; building the iOS app needs macOS and Xcode. These are machine prerequisites, documented with the tools, not in the repo.
- `android/` adds generated native files to the repo. They change only through `npx cap sync` or a reviewed edit.
- Device checks (rendering backend, touch, audio, frame rate, the back button, safe areas) happen on the emulator, BlueStacks and real devices, and stay pending until someone sees them.
- The deployment destinations for the web don't change. App store publishing, when the human wants it, adds new destinations and needs its own approval.

## How to reverse it

Delete `android/` (and `ios/`), `capacitor.config.json`, the Capacitor packages in `package.json` and the two scripts. The web build is unaffected throughout, so nothing else changes.

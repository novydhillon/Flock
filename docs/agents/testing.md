# Testing standards

Read by: workers writing code, reviewers judging tests, and the coordinator. `AGENTS.md` points here; [`tests/AGENTS.md`](../../tests/AGENTS.md) has the folder conventions.

- **Cover every path, not just the happy one.** Each unit of behaviour gets three kinds of test:
  - **Happy path:** valid input produces the expected result (a herd is delivered, a purchase succeeds, a level builds).
  - **Unhappy path:** invalid input and failures are rejected or surfaced correctly (insufficient bolts, a blocked route, a corrupt or old saved profile).
  - **Degenerate and edge cases:** empty herds, zero or maximum values, the first and last public levels (1 and 100, indexes 0 and 99), boundary footprints, repeated or rapid inputs, pause and restart mid-action, level replacement.
- **Use the real code.** Tests drive the real simulation, world, navigation and progression modules and build real Three.js geometry. Don't mock the code under test or the domain logic it relies on.
- **Substitute only at browser boundaries:** DOM (jsdom), Canvas, WebGL, WebAudio, `localStorage`, `requestAnimationFrame`, the clock and `Math.random`. Substitutes must behave like the real thing for that input, including failure modes: a WebAudio `resume()` that resolves after pause, storage that throws on write, a missing WebGL 2 context.
- **Be deterministic.** Use seeded levels, fixed `1/60` steps and a seeded random stream. Presentation randomness must not consume the simulation's sequence; a test that relies on it would hide that bug.
- **Assert on outcomes,** not that a function was called: delivered animals, clearance distances, saved profile contents, disposed resources, the absence of QA identifiers in a release build. A test must be able to fail; if breaking the code under test doesn't fail it, the test is wrong. Don't write tests that only restate constants.
- **Resources and lifecycles.** Changes to rendering or level setup check that level replacement disposes what it owns and nothing shared, and that nothing allocates geometry or materials per frame.
- **Bug fixes start with a failing test.** Before changing code, write a test that reproduces the bug and run it to confirm it fails *because of the bug*, with a failure message that shows the wrong result. It must not fail from a syntax error, missing setup or an assertion that can never pass. Then fix the code: the same test passes, unchanged, with the rest of the suite. Record the failing and passing output in the PR's test evidence.
- **Know what tests can't show.** Headless tests and DOM substitutes never establish rendered appearance, animation feel, sound, touch usability or phone FPS. Say so wherever results are recorded, and add phone smoke-check steps to `docs/DEVELOPMENT.md` instead.
- Add tests to the file that owns the behaviour (see the test map in `docs/DEVELOPMENT.md`), and keep the suite under about a minute.
- Never weaken, skip or delete a test just to get a green run. Fix the code, or file an issue explaining why.

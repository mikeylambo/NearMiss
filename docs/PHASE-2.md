# Phase 2 — independent refinement audit
Version 0.19.0 • development branch feat/body-control-motion-lab • November 30, 2026

## Implemented
- Earlier return-pass movement, shorter recipient pass lock and conservative collision broad phase.
- Seven Reflex Lab presets with real gameplay objectives.
- Bounded projectile reuse, rig-resource cleanup, adaptive render resolution, reduced-motion media and render diagnostics.
- Neutral-score personality calibration, wildcard variation, clutch response, elimination strategy and observation-based adaptation.
- Support-relative airborne state, procedural reach-limited throwing arm, stereo distance/direction and corrected threat arrows.
- AI interception timing and separate interception hints.

## Evidence
207/207 synchronous isolated checks across 36 test files (pure portions only). These checks used the actual fetched module sources with a lightweight module/test adapter, not native Node's complete test runner. Two initial adapter errors (multiple exported constants and same-line imports) were corrected and affected checks rerun. No claim of full native-suite success.

Exhibition matrix before interception correction: 72 completed seeded matches, 30 seconds each; all six courts, all four team sizes, all three difficulties. No non-finite or out-of-bounds athlete/projectile positions. 2,854 throws, 711 hits, 812 near misses, 411 catches, 620 passes, 565 completions, 46 return passes, 42 aerial receptions, zero interceptions. After interception correction, 54 team-only runs yielded 623 passes, 566 completions, 46 returns and one interception. This is evidence of functionality, not a final difficulty or balance verdict.

Alternate modes on the corrected revision: 18/18 ended; six courts each in Elimination, Untouchable and Survival, 12-second round/match setting, standard difficulty, seeded. Checked positions and finite velocities throughout. Survival can legitimately draw on timeout with multiple survivors; four of the six short Survival runs did so.

Reproduce with:
```sh
npm run audit:competition -- 30
npm run audit:competition -- --modes
```

## Release gates — open
- [ ] Install dependencies and run native `npm test` (including real Three scene, rig and WebSocket transport tests).
- [ ] Run `npm run build` and `npm run test:browser`; verify actual WebGL scene loads and error-free navigation, controls, match flow, replay, HUD and training.
- [ ] Inspect all six arenas in motion and verify textures, lights, visibility and media surfaces; measure actual performance on desktop and mobile.
- [ ] Verify imported-rig animation, ground contact, hand/ball alignment, full IK needs, camera comfort and audio levels/spatialization by observing the real game.
- [ ] Exercise two connected clients, synchronization and reconnect/room lifecycle.
- [ ] Capture real gameplay screenshots and video via the existing capture script.
- [ ] Human playtest for subjective movement, timing, readability, competitive balance and enjoyment; address findings before release.

Local dependency download and browser runtime were unavailable during this refinement. No real gameplay capture or FPS measurement was produced. Main remains untouched. This is a source-level refinement checkpoint, not a release candidate certification.

## CI follow-up
GitHub Verify run 46500633025 installed dependencies and executed the native suite: 208 passed, one failed (signed zero in threatDirection), one skipped (optional rig). Real Three scene construction/disposal and WebSocket lifecycle tests passed. Presentation capture run 46499400950 failed before rendering: Playwright 1.56.1 did not support the ubuntu-26.04 runner selected by ubuntu-latest. Normalize signed zero and pin both workflows to Ubuntu 24.04; rerun results pending verification. The native test and capture findings supersede the earlier local environment limitation where applicable.

## Native CI checkpoint
Revision `443cb953da139356a266a4588f73a0df8ae4e9a9`: native suite 209 passed, 0 failed, 1 skipped; Vite production build succeeded; Chromium install succeeded. Browser suite 13/14 passed; the remaining failure was the Circuit option enabled/disabled matcher despite the logged DOM containing `disabled`. Changed the test to assert the native `disabled` property and added an integration case for an actual catch replay and paused-state preservation. New test run pending. Capture workflow succeeded and uploaded 22 files, 25,211,711 bytes: https://github.com/mikeylambo/NearMiss/actions/runs/46513458402/artifacts/15425010257 . Binary files not independently inspected here. Native logs: https://github.com/mikeylambo/NearMiss/actions/runs/46513458405 . Human visual/audio evaluation remains open.

## First visual capture review
Inspected the actual 0.19 contact sheet: two views were blank (Rebound action and Crossline overview), and overhead gantries obscured indoor overviews. Cause of blank views not established. Added camera cuts on spectator subject/mode switches, conservative camera bounds and post-smoothing cover checks, aspect-fitted overhead framing with roof beams hidden only in overview, and simulation-time capture checkpoints rather than wall-clock-only waits. New native/browser/visual confirmation pending. Next visual target: production-quality Launch Court vertical slice and real athlete models.

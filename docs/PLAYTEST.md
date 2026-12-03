# Prototype 02 playtest

## Current build
- Real Three.js perspective renderer, procedural geometry and three courts.
- Offline 1v1–4v4, three bot difficulties, configurable time and score target, match results and pause.
- Drive, curve and skip throws; hold/release power; movement inheritance; floor/wall/cover rebounds.
- Jump pads and lateral physical dodges. No blanket dodge invulnerability. A confirmed close pass grants a real-time focus window; world slows while the player retains most movement speed.
- Catch only with empty hands, from the front; a successful catch is immediately throw-ready.
- Desktop, touch and basic gamepad in-match bindings; settings saved locally.
- Placeholder graphics, no audio or networking. Not a finished release.

## Controls
Desktop (v0.20 defaults, remappable in Settings): WASD move, mouse aim, hold/release left click (or R) to throw, right click (or G) to catch, Shift sprint (forward only), Space jump, F evade toward the held direction, Q/E sidestep, C crouch (hold) / slide (tap while running forward), X dive, V feint, Tab pass, B bend, T switch shoulder, Y curve spin, Z target camera, 1–5 throw type, Esc pause. Saved v0.19 bindings are migrated to these defaults once.
Touch: left virtual stick, drag uncovered world to aim, hold/release Throw, Dodge, Catch, Jump, cycle throw.
Gamepad: left/right sticks, RT throw, south jump, east dodge, west catch, north cycle, Start pause/resume. Full gamepad menu navigation not implemented.

## Acceptance checks
1. Each of the 3 courts loads, and every team size starts and finishes.
2. A direct projectile contacts the capsule even while dodging; a narrow successful pass awards style only once and initiates slow motion.
3. All throws rebound and expire; no permanent balls or blocked respawns.
4. Empty-hand frontal catch returns a ball; rear contact still damages.
5. Pad jump is higher than ordinary jump, and landing on a pad rebounds.
6. Pause freezes match time; backgrounding pauses; re-entering works.
7. On iPhone landscape and portrait, verify independent simultaneous stick/aim/action touches, safe area layout, charge cancel, and orientation changes.
8. Watch 5 full matches for bot cover stalls, camera clipping and FPS. Tune only after this test.

## Deliberate scope
The GitHub repository is public, whereas the shared SLU Web Shell 1.3.0 is private and unlicensed for public distribution. No private implementation or dependency is copied here. Use the documented shell generator with Three and arena-combat,party-multiplayer frames in a private integration checkout; wire the createMatch/step/events interface at gameplay handoff, and replace menu/input scaffolding with shared production services. The simulation must remain independent of renderer and shell. Do not embed private repository tokens.

Network play requires an authoritative match clock, input and event replication, and a design decision about global versus local focus time. The prototype's time scaling is offline only.

## Prototype 03 — counterplay pass
- Reflex Lab: stationary bots, periodic high and body-height feeds, 3-minute drill. Reposition near the middle for predictable shots.
- X / LEAN / RB: backward dodge. Q/E and B still lateral. One air dodge per jump, shared focus cost and recovery.
- C / FEINT / LB: fake windup, cancel charge, keep ball, bait nearby bots; cannot immediately throw during recovery.
- Counterthrows during focus have 12% launch speed bonus and run at player time rather than world time. Perfect grade lasts 1.05s, other grades .8s.
- Articulated elbows and knees, throw follow-through, backbend, air tucks, landing pose, collision-aware camera arm, focus roll/zoom, simple synthesized SFX. Reduced camera motion setting disables roll, zoom and shake, not mechanical slow time.
- Remaining: actual rendered/browser validation, full audio controls, reliable high-level AI pathfinding, production animation and assets, multiplayer.

## Automated browser gate (added, not yet verified in CI)
Run `npm run build`, `npx playwright install chromium`, then `npm run test:browser`. Covers map selection, menu transitions, practice, keyboard feint, pause, emulated mobile controls and orientation. Emulation is not physical-device testing. Incoming direction indicator is an approximate linear forecast, not a guarantee (curves, ricochets, and movement change the outcome).

## Prototype 04 — throwing lab
Five throw types: Drive (fast), Curve (manual spin, V / stick-click / SPIN), Skip (elastic floor rebound), Lob (high arc), Bank (low-loss walls). Aim assist intentionally does not steer Curve or Bank. Downward aim in the air with Drive gives an air spike. Release at .54–.72 seconds for a 7% speed bonus; holding longer retains full normal power. Charge guide uses the live environment integrator; it shows terrain bounces, not player collisions or future movement. Always available in Reflex Lab; optional in matches. Bank contact awards style, not extra score. Trajectory and release timing are provisional. Test all types on each map, especially camera alignment, cue readability, and edge ricochets. The shared geometry solver approximates sphere/box corners with expanded boxes.

Physics regression pass: 28 simulation tests including 12 extended court/team-size combinations, exact preview sample comparison, boundary release, high-speed cover collision, wall restitution and curve symmetry. Tests were executed in an isolated JS runtime; browser/CI run still pending.

## Prototype 05 — rival intelligence
Six selectable rival styles with shared rules and deterministic, delayed decisions. Mixed roster assigns different styles by slot. Bots route around expanded cover corners, spread from teammates, wind up visibly, track stamina, predict approaching threats, sometimes catch, use jump pads, and search candidate curve/bank trajectories with the shared physics solver. Difficulty modifies decision cadence, reaction delay, aim error and defense chance, not damage or projectile speed. The player still has exclusive offline bullet-time. Rival names above the reticle show the current aimed-at opponent. The route planner is a small visibility graph, not a full navigation mesh; trick shots are approximate and can miss. Verify that the styles feel distinct and fair, and profile frame time in 4v4 on phones.

AI follow-up: All-Rounder changes range, defense and throw mix based on completed player exchanges. Trick search has a 1.5s per-bot cooldown. Three seeded 45s 4v4 simulations (one per difficulty and court) completed; this is not a balance benchmark or phone performance measurement.

## Prototype 06 — modes and local progression
Elimination: one-hit team rounds, first to two, five-round cap, timer resolves by surviving athlete count. Last Athlete Standing: six individual one-hit athletes with distinct colors, no respawn, multiple survivors at timeout draw. Untouchable: evade grades 100/200/300, catch 150, bank hit 100, focus-counter hit 200; ordinary tags do not score. Bots can earn style, but time dilation remains player-exclusive. Rival Circuit: six sequential duels, fixed maps/difficulties, first to four tags. Local wins, matches, cleared rivals and best style survive refresh. Reflex Lab unranked. Rules and values provisional. Eliminated player has fixed-camera spectating, no switching yet.

Follow-up: eliminated athletes now automatically spectate a surviving teammate or rival. Practice respawn returns to the drill position. Browser test added for Circuit unlock and reload persistence (not executed here).

## Prototype 07 — Season Zero look pass
Original procedural sports identity: Launch Court indoor vault, Switchyard industrial containers and gantries, Skyline rooftop towers. Court layout and collision dimensions unchanged; low rail presentation still abstracts full-height boundary rebounds. Articulated helmeted athletic suits, team-color seams, spin-oriented ball graphics, distinct trail lengths, pooled impact particles and rings. Broadcast HUD, focus indicator, custom SVG mark, safe-area responsive styling. Reduced motion suppresses expanding rings and lowers particle count. This is a first art pass, not final character/key art or a measured GPU budget. Verify material contrast, readability, WebGL performance and camera alignment on actual devices.

Visual follow-up: transparent seven-unit perimeter net cues the otherwise invisible rebound boundary; collision still extends above the visible net. Added real Three.js scene-construction test (no WebGL context) to npm test. The test is configured but not executed here because the container cannot reach GitHub/npm or load Three.js.

## Online architecture (0.8 foundation)
Authoritative 120 Hz room simulation. Two human opponents (one per team); other slots use bots. Either human can earn a personal focus window which slows the world globally; only athletes with an earned window retain .78 movement speed and counterthrow clock. Both receive identical human movement/reload/stamina rules. Server measures charge, accepts monotonic input sequences, consumes action edges once and clears stale input. Offline rules unchanged. This commit is the server-independent room core, not yet a deployed multiplayer service.

## 0.8 room alpha
Run npm install, npm run build, npm start; browse localhost:8080 or LAN IP from another device. Dev: npm run dev:server plus npm run dev. Create room, share code, second joins, host starts. Two opposite-team humans, 1v1–4v4 with bot fill. Exhibition, Elimination, Untouchable (other modes fall back to Exhibition). 120Hz server, 20Hz snapshots, 30Hz inputs, 30s same-page reconnect, rate/payload limits and room cleanup. No prediction/interpolation, cloud progression, ranked play or public hosting. Exit forfeits rather than pausing. Long-lived Node WebSocket host needed; HTTPS/WSS reverse proxy for public hosting. Not transport/browser tested here.

## 0.9 polish pass
Persistent volume, sensitivity, vertical inversion, FOV, rendering pixel-density presets, FPS display, supported controller/device haptics, pause settings, optional five-step Reflex Lab objective guide, and structured results. Fixed camera obstruction shortening (previously lerped the offset to itself), protected-spawn aim assist, red-side round announcement, bounded online events, reconnect exhaustion, actor transform smoothing (not prediction). Real socket test and browser settings/lab test added; require dependencies and runtime to execute. Check phone safe areas, touch target overlap, audio levels, input latency and actual visual quality before release. No public server deployed.

Follow-up polish: keyboard K skips Reflex Lab objectives even with pointer lock; improved touch scrolling in setup, lost-capture charge cancel, true frame-interval FPS indicator, low-health and reload feedback. Reload bar is approximate across throw types. Device test still required.

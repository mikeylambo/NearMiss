# HUD v2: before / after (1280x720, Launch Court, Quick Play 3v3)

Capture: `/tmp/tools/hudshots.mjs` style harness, seeded `Math.random`, same court and wide camera, 4.2 s after match start.
AI positions differ slightly between frames (frame-timing), the court and camera are identical.

Simulated / forced states (labelled, not natural play):
- `empty` and `held`: `player.hold` forced false / true.
- `evade`: a real `near` event pushed into `state.events` with label PERFECT EVADE, +120. The before frame injects the same text into the old notice.
- `catch`: an incoming ball injected from the front plus `state.slow` set so the catch window can be photographed. The old HUD has no catch cue.

Files: `before-*.webp`, `after-*.webp`, `compare-*.webp` (stacked).

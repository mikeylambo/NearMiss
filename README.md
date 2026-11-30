# NEAR MISS

Original third-person arcade dodgeball: trampoline movement, precise evasions, cinematic focus and counterthrows. Offline first, competitive online later.

Repository is public; the private SLU Web Shell is not vendored or required for the public build. The game uses an independent Three.js/Vite implementation, with a renderer-independent simulation and shell-compatible lifecycle planned. No SNOWBALLZ code or assets.

## Run

```sh
npm install
npm run dev -- --host 0.0.0.0
npm test
npm run build
```

Prototype 04 adds five differentiated throws, controllable curve spin, precision releases, air spikes, shared trajectory preview and swept arena ricochet physics. Browser automation is configured; see the Actions tab for execution status. See `docs/PLAYTEST.md` for controls, known gaps and acceptance checks.

Prototype 05 introduces selectable tactical rivals, delayed reactions, visible windups and cover routing. See the playtest notes for tuning limitations.

Prototype 06 adds six game modes, local rival-circuit progression and persistent match records.

Prototype 07: Season Zero procedural sports look, distinct courts, athlete silhouettes, spin/trail effects and a broadcast interface.

## Private rooms alpha
Run npm install, npm run build, npm start; connect two clients to the same port 8080 server. See docs/PLAYTEST.md. No public server deployed.

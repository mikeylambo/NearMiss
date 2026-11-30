# NEAR MISS Motion Lab / Body Control R&D

An offline, dependency-free browser study of the actual Mesh2Motion GLB export. Open public/motion-lab.html in a browser (or /motion-lab.html when running the Vite game); use the file picker to load exported-model.glb or the curated 35-clip pack delivered separately. No file is uploaded. The full export contains 250 clips, 66 nodes, no skin or mesh. Source SHA-256: 362b583b0a84ffe658d46f06271a3d7acd2ce66b413133ee37ede68f7fa4e75e.

- Clip playback, scrub, frame step, playback speed, camera orbit and in-place switch.
- Upper-body world-axis lean/bend experiment and Crouch_Idle local-pose blending; reference pose ghost and illustrative ball lane.
- A/D lateral lean, W/S bend, C crouch, Space play/pause. Sliders and presets also support touch.
- The skeleton proxy is deliberately not a finished character mesh. No IK, collision, throwing release event or gameplay integration yet. Crouch blend affects the entire skeleton; future game layer must mask lower body and preserve arm action. World-axis lean is a study, not final character-relative control.

Asset source: https://github.com/Mesh2Motion/mesh2motion-assets (CC0); application source https://github.com/Mesh2Motion/mesh2motion-app (MIT). The binary export is not committed; local file loading avoids shipping the entire library. Curated subset trims unused clips and buffer views without changing the original samples.

Validation: Chromium DOM-injected standalone HTML loaded 35-clip embedded pack and original 250-clip GLB; all 250 sampled midpoint world transforms were finite. Scrub, backbend, file import and portrait layout exercised; no page exceptions observed. Browser navigation was restricted in the test environment, so actual Vite route has not been verified.

Next: validate a simplified skinned athlete against this rig, select throw release markers and foot contact frames, then implement character-relative layered spine control and authoritative collision/hand-release geometry in the simulation.

## Body Control 2.0 / gameplay experiment
Hold J/L for lateral lean, I/U for backward/forward bend, N for crouch. On controller use D-pad and LT; on touch use BODY stick and CROUCH. Existing Q/E/X burst dodges remain unchanged and override manual posture while active. Posture targets are bounded, diagonal lean normalized, smoothed on the real-time simulation clock and released on input loss. Deep posture reduces translation speed; no added invulnerability. Manual-only near misses require a projectile that would have contacted the neutral body to pass the displaced body. Two swept capsule segments represent the lower and upper torso; release origin shifts with posture. Both online athletes use the same server logic. The proxy upper-body pivot and legs are independently posed; actual Mesh2Motion skinned character retargeting, hand IK, limb collision, slide/dive, full release timing and physical-device testing remain pending. The main branch is untouched.

## Athletic Movement 2.1
Slide (G / R3) requires 4.5 units/s ground speed and retains existing momentum; dive (B / LT+B) uses the input direction, falling back to facing. Both use focus, recovery windows, actual low posture volumes and directional drag, never invulnerability. Throws/catches remain possible in motion; jump and burst evade cannot cancel commitment. Shoulder swap (T / View) mirrors camera, proxy throwing arm and release lateral origin. These are provisional gameplay values and procedural poses, not Mesh2Motion clip integration or actual hand IK. Physical playtesting and final mobile layout remain pending.

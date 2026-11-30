# NEAR MISS Motion Lab / Body Control R&D

An offline, dependency-free browser study of the actual Mesh2Motion GLB export. Open public/motion-lab.html in a browser (or /motion-lab.html when running the Vite game); use the file picker to load exported-model.glb or the curated 35-clip pack delivered separately. No file is uploaded. The full export contains 250 clips, 66 nodes, no skin or mesh. Source SHA-256: 362b583b0a84ffe658d46f06271a3d7acd2ce66b413133ee37ede68f7fa4e75e.

- Clip playback, scrub, frame step, playback speed, camera orbit and in-place switch.
- Upper-body world-axis lean/bend experiment and Crouch_Idle local-pose blending; reference pose ghost and illustrative ball lane.
- A/D lateral lean, W/S bend, C crouch, Space play/pause. Sliders and presets also support touch.
- The skeleton proxy is deliberately not a finished character mesh. No IK, collision, throwing release event or gameplay integration yet. Crouch blend affects the entire skeleton; future game layer must mask lower body and preserve arm action. World-axis lean is a study, not final character-relative control.

Asset source: https://github.com/Mesh2Motion/mesh2motion-assets (CC0); application source https://github.com/Mesh2Motion/mesh2motion-app (MIT). The binary export is not committed; local file loading avoids shipping the entire library. Curated subset trims unused clips and buffer views without changing the original samples.

Validation: Chromium DOM-injected standalone HTML loaded 35-clip embedded pack and original 250-clip GLB; all 250 sampled midpoint world transforms were finite. Scrub, backbend, file import and portrait layout exercised; no page exceptions observed. Browser navigation was restricted in the test environment, so actual Vite route has not been verified.

Next: validate a simplified skinned athlete against this rig, select throw release markers and foot contact frames, then implement character-relative layered spine control and authoritative collision/hand-release geometry in the simulation.

# NEAR MISS — Reviewed CC0 texture pack

13 sets / 39 maps. Source run: https://github.com/mikeylambo/NearMiss/actions/runs/46544787868 (artifact 15438686032). The publish workflow checks the aggregate SHA-256 of all 41 texture-directory files against the exact reviewed ZIP before committing. All source assets are CC0 from ambientCG or Poly Haven. Albedos are grayscale lightness-adjusted derivatives; OpenGL normal and roughness maps are original downloaded JPG maps. Mesh uses source opacity baked into albedo, not real cutouts. All maps verified 1024x1024 JPEG. 2x2 contact sheet inspected at preview scale; seam metrics are heuristic, not proof of perfect tiling. No retired resin or composite. Actual game integration and appearance are pending.

- rubber: Fine uniform granules, lightened from dark source.
- alloy: Subtle brushed grain; no strong motif.
- concrete: Mottling repeats mildly; use generous tile scale.
- corrugated: Regular vertical ribs; subtle contrast after neutralization.
- plate: Regular tread pattern, no heavy isolated wear like rejected 007C.
- paver: Rectangular blocks; inspect grout boundaries at full gameplay scale.
- glass: Framed facade surrogate, not optically accurate frosted glass.
- asphalt: Fine aggregate, no painted lines visible.
- mat: Fine fabric weave; inspect minor edge discontinuity at intended repeat.
- cushion: Diagonal stitched pattern; no buttons visible.
- marble: Light veining has some repetition; adjust world repeat or contrast.
- brass: Brushed steel surrogate, not chemically brass; tint gold in renderer.
- mesh: Regular grille with opacity baked into albedo; not actual holes.

The source acquisition report and tiled contact sheet are in this directory. The runtime assets live at public/textures/ with manifest.json and CREDITS.md. This is an asset-only branch; merge or cherry-pick the texture commit into the current development branch as appropriate.

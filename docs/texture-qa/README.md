# NEAR MISS — Reviewed CC0 texture pack

13 sets / 40 maps (39 PBR maps + 1 separate opacity). Source run: https://github.com/mikeylambo/NearMiss/actions/runs/46544787868 (artifact 15438686032). The publish workflow checks the aggregate SHA-256 of all 41 texture-directory files against the exact reviewed ZIP before committing. All source assets are CC0 from ambientCG or Poly Haven. Albedos are grayscale lightness-adjusted derivatives; OpenGL normal and roughness maps are original downloaded JPG maps. Mesh includes original source opacity as a separate file; its older baked albedo is retained for backward compatibility. All maps verified 1024x1024 JPEG. 2x2 contact sheet inspected at preview scale; seam metrics are heuristic, not proof of perfect tiling. No retired resin or composite. Actual game integration and appearance are pending.

- rubber: Fine uniform granules, lightened from dark source.
- alloy: Subtle brushed grain; no strong motif.
- concrete: Mottling repeats mildly; use generous tile scale.
- corrugated: Regular vertical ribs; subtle contrast after neutralization.
- plate: Regular tread pattern, no heavy isolated wear like rejected 007C.
- paver: Rectangular blocks; inspect grout boundaries at full gameplay scale.
- glass: Facade006 single-pane derivative with narrow mullions, subtle neutral contrast and low roughness; intended 0.9 x 1.6 m panel scale.
- asphalt: Fine aggregate, no painted lines visible.
- mat: Fine fabric weave; inspect minor edge discontinuity at intended repeat.
- cushion: Leather036C soft rounded diamond quilting; recommended ~60–80 cm repeat width (adjust to 8–20 cm cells).
- marble: Light veining has some repetition; adjust world repeat or contrast.
- brass: Brushed steel surrogate, not chemically brass; tint gold in renderer.
- mesh: Fence007B retains existing maps and now includes original opacity.jpg for actual cutouts when wired into the renderer.

The source acquisition report and tiled contact sheet are in this directory. The runtime assets live at public/textures/ with manifest.json and CREDITS.md. This is an asset-only branch; merge or cherry-pick the texture commit into the current development branch as appropriate.

## Replacement review
Candidate run https://github.com/mikeylambo/NearMiss/actions/runs/46547425137, artifact 15439635297. Inspected 12 downloaded candidates, 2×2 albedo/normal/roughness views and directional-normal previews before publishing. All selected source pages declare CC0; no third-party assets.

Cushion: Leather036A rejected for dense stitching; Leather036C selected for broad pillowed diamonds; Leather036D rejected as plain grain. Leather036C albedo neutralized, normal and roughness unchanged. Glass: Facade005 rejected as mosaic; Facade006 selected only after extracting one 73×128-pixel panel and remapping to 1K, reducing mullions to ~2% of the tile and blending wrap edges. This is explicitly a resampled source derivative; real glass reflections still require material/lighting setup. Brass: Metal008 scratched and Metal058B oxidized, both rejected; Metal010 unchanged. Mesh: SheetMetal001 rejected due to wear and noticeable normal/roughness wrap discontinuity; Fence007B native opacity selected, existing maps unchanged.

New/replaced maps verified 1024×1024 JPEG, GL normals, roughness. All seven exact map SHA-256 values are asserted by scripts/prepare_cc0_replacements.py before installation. 2×2 preview showed no visible unintended seams; JPEG/roughness numeric edge differences remain nonzero and are recorded (not proof of mathematical equality). Source and modified albedos are shown in the comparison sheets. Runtime art/UV scale, transparency and reflections remain unverified. Use manifest.mesh.opacity as an optional alpha-map URL; the loader must explicitly consume it to enable cutouts.

# Characters (settled roster, v1 sheets)

Source art for the athlete swap. Not shipped: nothing under `art/` is served by the game.

- `sheets/` the six approved front / side / back sheets (1536×1024, neutral grey background, A-pose, same scale across views).
- `views/` each sheet cropped into single `-front` / `-side` / `-back` images (640×1024) for multi-image-to-3D.

| id | name (working) | build | hair | personal trim |
|---|---|---|---|---|
| 01 | blond-curls-bruiser | heavy, wide | blond curls | orange |
| 02 | lean-dark-hair | tall, lean | black, short, messy | none (grey-blue vest, grey sleeves) |
| 03 | braids-bruiser | heavy, wide | black braids | rust seams |
| 04 | low-ponytail-vest | mid | brown low ponytail | purple face paint, purple shoes |
| 05 | high-ponytail-shorts | mid, athletic | black high ponytail | green knee-pad marks |
| 06 | curly-puff-jumpsuit | mid, athletic | dark curly puff, headband | yellow face paint, yellow knee marks |

## Colour system (the contract with `src/team-color.mjs`)

Every character is a **dark grey base** with a **cyan team-accent zone** (chest/shoulder panel, shorts or leg stripes, shoe trim).
At runtime the cyan zone is recoloured to the actor's team colour (cyan team keeps cyan, crimson team gets `0xff5376`) with the
texture's own shading preserved. Everything else is fixed.

Rules that keep this working, for any texture Meshy produces:
- The accent zone must stay a flat saturated cyan (hue ≈ 186–192°, saturation ≥ 0.45). The default key is `0x59dfff`
  (`DEFAULT_KEY`); the mask is hue ±0.05, min saturation 0.45.
- Nothing else may sit near that hue. The steel-blue vest on 02 was close enough to bleed before the tolerance was tightened;
  keep other blues well away (greyer or more purple) and keep personal trim orange / purple / yellow / green.
- If a model's accent comes out a different cyan, pass `{key: 0xRRGGBB}` rather than repainting: `previewModel(buffer, {key})`
  and `attachAthlete` reads `template.accent`.
- Check any new texture with the harness (below) in both team colours before accepting it.

## Pipeline

1. **Static mesh with Meshy** from the three views (multi-image-to-3D), textured, PBR, 2K, A-pose, GLB, ~10–15k triangles.
   Reject and rerun if arms touch the torso, hands are fused, or the head is tilted.
2. **Do not use Meshy's rigging or animation.** The game's rig loader (`src/skeletal-athlete.mjs`) only accepts a skinned
   **Mesh2Motion humanoid** (`root`, `mixamorigHips`, `mixamorigSpine/1/2`, `mixamorigRightHand`) with the 18 clips in
   `REQUIRED_CLIPS` (`src/animation-plan.mjs`). Meshy's skeleton is different and its clips don't map.
3. **Resize** to athlete height (1.9 m, origin at bottom).
4. **Rig + clips in Mesh2Motion**, export GLB.
5. Load through the existing rig-file input, then re-run the readability harness.

## Judge a character before it is rigged

```
npm run build
CHROME=/path/to/chrome VENUES=0,3 node scripts/character-readability.mjs path/to/model.glb
#   no model yet?  node scripts/character-readability.mjs --synthetic
```
Writes `docs/env-art/chars/<name>-v<venue>-spawn.png` plus 3× crops of the ally and enemy groups. The model stands in for the
procedural athletes in the real venue and camera, in both team colours, visual only (no sim changes).

## Known readability risks (from the small-size test on the dark venues)
- Dark bases vanish on the dark floors; the cyan/crimson zone is what carries the read, so keep it large (chest panel, not piping).
- Keep white off the chest and thighs (ball crosses there). These sheets already do.
- Hair is the silhouette: 01 curls, 03 braids and 06 puff are the most distinctive; expect Meshy to give them as solid masses.

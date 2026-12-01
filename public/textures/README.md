# CC0 PBR texture sets

Drop sets here and list them in `manifest.json`. Empty manifest = the built-in procedural tiles are used.
Only **CC0** sources: ambientCG.com and Poly Haven (polyhaven.com/textures). No attribution required, but keep a line in CREDITS.md.

## Slots (one set per surface type; each court already maps to these)
| type | used by | look to search for |
|---|---|---|
| rubber | Launch Court floor + cover | black/dark grey rubber floor, gym rubber, EPDM |
| concrete | Switchyard floor, Parking Deck columns and cover | worn painted concrete, cast slab, form-board marks |
| paver | Skyline floor | rooftop pavers / large tile, light grey |
| plate | Switchyard cover | diamond/tread plate, anti-slip steel |
| alloy | Launch Court + Skyline structure | brushed aluminium |
| corrugated | Switchyard structure | corrugated metal |
| glass | Skyline structure | glass panel/frosted glass |
| cushion | Apex wall pads, cover; Apex structure | padded vinyl / stitched leatherette panels |
| mesh | boost pads | metal grille/mesh |
| asphalt | Parking Deck floor | dark asphalt or painted garage concrete, fine aggregate |
| mat | Apex floor | woven trampoline mat / sport-court vinyl, tight weave, matte |
| marble | Hotel Lobby floor + cover | polished light marble tile, subtle veining |
| brass | Hotel Lobby structure | brushed brass / gold metal, fine linear grain |
(`resin` and `composite` are retired from venues but still render procedurally if referenced.)

## Files per set
`public/textures/<type>/albedo.jpg`, `normal.jpg` (OpenGL/Y+), `roughness.jpg`. 1K (1024²) JPG, seamless/tileable. Use `.png` and `"ext":"png"` if needed.

## manifest.json
```json
{ "rubber": {"dir": "/textures/rubber"}, "concrete": {"dir": "/textures/concrete"} }
```
Albedo should stay fairly neutral/light: the court colour tints it (so one set serves every venue palette).

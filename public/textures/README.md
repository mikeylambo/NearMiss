# CC0 PBR texture sets

Drop sets here and list them in `manifest.json`. Empty manifest = the built-in procedural tiles are used.
Only **CC0** sources: ambientCG.com and Poly Haven (polyhaven.com/textures). No attribution required, but keep a line in CREDITS.md.

## Slots (one set per surface type; each court already maps to these)
| type | used by | look to search for |
|---|---|---|
| rubber | Launch Court floor, cover | black/dark grey rubber floor, gym rubber, EPDM |
| concrete | Switchyard floor, Crossline structure | worn painted concrete, industrial slab |
| paver | Skyline floor | rooftop pavers / large tile, light grey |
| resin | Rebound Hall floor | smooth sport resin / polished concrete, low relief |
| composite | Apex floor | carbon-fibre weave or composite panel |
| plate | Crossline floor, Switchyard cover | diamond/tread plate, anti-slip steel |
| alloy | structures | brushed aluminium |
| corrugated | Switchyard structure | corrugated metal |
| glass | Skyline structure | glass panel/frosted glass |
| cushion | Rebound cover | padded leather/vinyl panel |
| mesh | boost pads | metal grille/mesh |

## Files per set
`public/textures/<type>/albedo.jpg`, `normal.jpg` (OpenGL/Y+), `roughness.jpg`. 1K (1024²) JPG, seamless/tileable. Use `.png` and `"ext":"png"` if needed.

## manifest.json
```json
{ "rubber": {"dir": "/textures/rubber"}, "concrete": {"dir": "/textures/concrete"} }
```
Albedo should stay fairly neutral/light: the court colour tints it (so one set serves every venue palette).

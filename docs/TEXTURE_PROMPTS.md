# NEAR MISS: CC0 texture prompts (give these to GPT)

## Master prompt (paste first)

> I'm building a stylised 3D arcade dodgeball game (Three.js). I need **CC0-licensed PBR texture sets** from **ambientCG.com** or **Poly Haven (polyhaven.com/textures)** only. Do not use any other site, and do not use anything that isn't explicitly CC0.
> For each slot below, pick ONE set and give me: the asset name + page URL, the license line shown on the page, and download links for the **1K JPG** version of: Color (albedo), NormalGL (OpenGL / Y+), and Roughness. If a set has no roughness map, say so.
> Requirements for every set: seamless/tileable, **neutral and light albedo** (the game tints it per venue, so avoid strong colour and avoid baked lighting/shadows), no text, logos, or brand marks, no visible repeating "hero" feature (a single stain, crack, or sticker), and no photos of people. Prefer subtle relief over dramatic relief.
> Return a table: slot | asset name | URL | licence | notes (what looks off or what to avoid). Then rename the files to `albedo.jpg`, `normal.jpg`, `roughness.jpg`, and place each in a folder named after the slot.

Folder layout: `public/textures/<slot>/albedo.jpg | normal.jpg | roughness.jpg`.
Then list the finished slots in `public/textures/manifest.json` as `{ "rubber": {"dir": "/textures/rubber"}, ... }`. Missing slots simply keep the built-in procedural look.

## Slots, grouped by map

### 01 LAUNCH COURT (night, indoor arena, rubber floor, alloy structure)
| slot | what to search for |
|---|---|
| `rubber` | "black rubber floor", "gym rubber", "EPDM granule", "rubber tiles". Dark grey is fine, but the albedo must still be mid-light, not near black. Fine speckle, no coin-dot pattern that is too regular. |
| `alloy` | "brushed aluminium", "brushed metal", "anisotropic metal". Fine linear grain, no scratches that read as a pattern. |

### 02 SWITCHYARD (dusk, shipping-container yard and crane)
| slot | what to search for |
|---|---|
| `concrete` | "worn concrete", "painted concrete slab", "concrete floor", "poured concrete". Light grey, mild stains only. |
| `corrugated` | "corrugated metal", "corrugated steel sheet", "shipping container wall". Vertical ribs, light rust at most. |
| `plate` | "diamond plate", "tread plate", "checker plate steel". Even diamond pattern. |

### 03 SKYLINE (rooftop, city, glass)
| slot | what to search for |
|---|---|
| `paver` | "rooftop pavers", "large concrete tile", "paving slabs", "stone tile floor". Light grey, thin grout lines. |
| `glass` | "frosted glass", "glass panel", "glass facade". Soft, low-contrast, optional framing grid. |

### 04 PARKING DECK (night, concrete garage, green fluorescent)
| slot | what to search for |
|---|---|
| `asphalt` | "painted garage concrete", "asphalt", "dark asphalt fine", "parking lot". Fine aggregate speckle, no cracks, **no painted lines, arrows, or stains**. |
| `concrete` | (shared with Switchyard) prefer a variant with faint formwork or board marks for the columns. Same rules as above. |

### 05 APEX (daytime trampoline park: bright, padded, colourful)
| slot | what to search for |
|---|---|
| `mat` | "woven fabric", "trampoline mat", "sports court vinyl", "polypropylene weave", "textile weave", "synthetic fabric". Tight, regular weave that reads at a distance, matte. |
| `cushion` | "padded leather", "vinyl padding", "leatherette", "quilted leather", "stitched upholstery". Soft panels with stitching, **no buttons or tufting**, and no logos. |

### 06 HOTEL LOBBY (warm gold interior, premium)
| slot | what to search for |
|---|---|
| `marble` | "polished marble", "marble tile", "white marble", "carrara", "calacatta". Light cream/white, soft veining, thin grout. |
| `brass` | "brushed brass", "gold metal", "brass", "polished gold". Fine linear grain. The albedo should stay a pale neutral. The game applies the gold tint. |

### SHARED (all maps)
| slot | what to search for |
|---|---|
| `mesh` | "metal grille", "perforated metal", "wire mesh", "steel grating". Used on the boost pads, so it needs a strong, regular open pattern. |

## Count: 13 slots

`rubber, alloy, concrete, corrugated, plate, paver, glass, asphalt, mat, cushion, marble, brass, mesh`

Retired (don't fetch): `resin`, `composite`.

## Acceptance checklist (for GPT to verify before returning)
- [ ] Source is ambientCG or Poly Haven, and the page states CC0 / Creative Commons Zero.
- [ ] 1K JPG, seamless (tile a 2×2 and check there are no seams).
- [ ] Albedo is neutral and light, with no baked light or shadow.
- [ ] Normal map is OpenGL (Y+). If only DirectX is available, flip the green channel.
- [ ] No text, logos, people, or one-off hero details.
- [ ] A `CREDITS.md` line per set: slot, asset name, URL.

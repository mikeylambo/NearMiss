# NEAR MISS: art direction

**References (the target):** Swish (sunlit stadium, warm low sun, clean broadcast HUD, name tags), Snowballz (daylight,
soft sun and rim light, debris bursts), Speedball Legends (cel shading, thick dark outlines, flat colour blocks, violet
shadows, peach-gold skies), Rocket League (arena feel: bright bowl, crowd, readable pitch, game-state screens).
The Nm1–Nm6 sheets are early concept/marketing art, not the in-game target.

## Pillars
- **Sunlit sport, not neon night.** Every venue is day or golden hour: blue zenith, peach-gold horizon, soft cumulus.
  Parking Deck is the one covered venue.
- **Cel + ink.** Post pass (`src/post.mjs` CelInkShader): depth-based outlines on silhouettes and creases, three soft tone
  bands, lilac-violet shade (never black), +16% saturation. Lines fade with distance so crowds stay clean.
- **Violet bounce.** Hemisphere ground colour is violet so shadowed sides read lilac; warm low sun gives long readable shadows.
- **Open bowls.** Launch Court has no roof: the bowl, end arches and stands sit under open sky.
- **Readability first.** Team colour (cyan/crimson) lives on athletes (rim light), rings and the ball; floors stay mid-value so
  athletes and balls pop.

## Done in the follow-up pass
- Sky: domain-warped fbm cloud deck (perspective-correct, sun-lit tops, violet undersides, silver linings, slow drift),
  Mie forward glow and an HDR sun disc; sky is excluded from the cel pass so it never bands.
- Daylight reflection environments (open sky, warm sun) for Launch Court, Switchyard and Skyline; brighter pitch per venue.
- Skyline: daylight glass curtain-wall towers; neon accent strips toned down.
- Swish-style white name tags (team square, ball indicator, distance fade, declutter) and a context action bar with keys.
- Snowballz-style impact debris (lit tumbling shards that bounce) and dust puffs on hits, catches and landings.

## Next visual steps
- Trampolines: padded safety frames coloured by boost class (blue standard, orange high, violet low), charcoal mat,
  painted rings with only a faint glow.
- Crowds: raked bleachers behind both end lines on open venues, ~300 fans, home/away sections leaning to team colours,
  waving team flags that ripple harder when the crowd is excited.

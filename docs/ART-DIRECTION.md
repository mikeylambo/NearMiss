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

## Next visual steps
1. Brighter, more saturated pitch surfaces per venue (Rocket League pitch read).
2. Swish-style white name tags over athletes and an action-prompt bar.
3. Debris/impact bursts on hits and catches (Snowballz).
4. Re-tint Skyline towers for daylight glass; daylight treatment for neon signage.

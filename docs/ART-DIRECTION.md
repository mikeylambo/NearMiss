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

## Done in the upgrade pass
- Real crowds: Quaternius CC0 people baked to `public/crowd/crowd.bin` (12 bodies x idle/cheer/clap), jerseys in team colours.
- Time of Day (Settings > Display): Signature per venue, Noon, Golden Hour, Dusk (floodlights on open venues), Random.
- Broadcast fly-in on round one: drone orbit with roof cutaway, letterbox, any input skips; off with reduced motion/online.
- Rounded bevels on cover, crates, benches, seats and venue-set boxes (`src/bevel.mjs`).
- Hybrid set dressing: CC0 props baked to `public/props/props.bin` — Apex palm groves, Lobby potted palms,
  Skyline AC plant/antennas/dish, Switchyard light poles, Parking Deck AC units. Meshy hero landmarks slot in later.

## Sound and signature moments
- Recorded stadium crowd (CC0): a bed that swells with match energy, "ooh" gasps on near misses, roars on outs and catches,
  round-win eruptions, kickoff surge, pressure chants in the final 20 s. Settings > Display > CROWD volume.
- Recorded impact layers (Kenney CC0) under the synth cues: hits, body catches, wall ricochets, pad bounces, landings, pickups.
- Soundtrack slots: drop tracks into `public/audio/music/` and list them in `tracks.json` (menu / match / final); the procedural
  underscore stays as the fallback. Music and SFX low-pass + reverb open up during bullet time.
- Near miss: doppler pass-by and heartbeat, camera swings toward the ball side and pulls in, radial smear + chromatic pulse,
  longer ball streaks while focus is active.
- Match finale: freeze-frame + result banner, automatic REPLAY of the decisive play (skeletal athletes), winners celebrate
  (fist-pump overlay + hops) under an orbiting camera, then results. Any input skips; off for drills/online/reduced motion.

## Next visual steps
- Meshy landmarks per venue (one hero piece each) once credits are back.
- Trampolines: padded safety frames coloured by boost class (blue standard, orange high, violet low), charcoal mat,
  painted rings with only a faint glow.
- Crowds: raked bleachers behind both end lines on open venues, ~300 fans, home/away sections leaning to team colours,
  waving team flags that ripple harder when the crowd is excited.

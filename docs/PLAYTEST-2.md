# Near Miss · Playtest 2 checklist

Branch `claude/trusting-archimedes-m9zqk9`. Run `npm run dev`, open the game, turn on **Settings > FPS DISPLAY**.
For each note, jot the map + time of day; the FPS readout line (FPS · scale · calls · tris · tier) is gold for perf notes.

## 1. First minute
- [ ] Fly-in: length (~4 s) feels right? Too long after the 3rd match? Skip with any key/button works.
- [ ] Crowd swell at kickoff, audible but under the action.
- [ ] Controls feel the same as last playtest (strafe/backpedal speed, dive, slide, centre line).

## 2. Feel of a near miss
- [ ] Bullet time reads instantly: camera swing toward the ball, edge smear, muffled room, heartbeat, crowd "ooh".
- [ ] Camera swing strength: too much / right / too little? (nausea check)
- [ ] Perfect evade feels clearly bigger than a graze.
- [ ] Counter-throw out of bullet time still feels responsive.

## 3. Sound mix (with your soundtrack in `public/audio/music/`)
- [ ] Crowd vs music vs SFX balance at default sliders (Master 65, Music 22, Crowd 80).
- [ ] Hits and catches have weight; pad bounces and wall ricochets readable by ear.
- [ ] Final-20 s chant and the round-win eruption land at the right moments.
- [ ] Anything repetitive after a few matches?

## 4. Match finale
- [ ] Freeze + VICTORY/DEFEAT banner (~2 s), REPLAY of the decisive play, winners' celebration (~4 s), results.
- [ ] Total length OK? Should Watch mode (AI vs AI) play it too?
- [ ] Rematch from results starts cleanly.

## 5. Every map, every time of day
Settings > Display > Time of Day: Signature, Noon, Golden Hour, Dusk, Random.
- [ ] Launch Court · Switchyard · Skyline · Parking Deck · Apex · Hotel Lobby
- [ ] Cover and pads readable; athletes pop from the floor; no blown-out highlights at Dusk.
- [ ] Props (palms, AC units, poles) never block the gameplay camera.

## 6. Performance
- [ ] FPS on Auto at 1080p on the MacBook and the GTX 1080 PC (note the tier: HIGH/LOW).
- [ ] Settings > Quality > Performance: props hidden, half crowd, no bloom, cheaper shadows. Still looks shippable?
- [ ] Any hitch when the finale replay starts or when a match loads.

## 7. Controller (if available)
- [ ] Menus fully navigable; fly-in/finale skip with any button; deadzones; rumble.

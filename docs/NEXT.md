# NEAR MISS: handoff

## v0.24 playtest build (Dec 2026, `claude/playtest-build`)
- **Online hosting** (`deploy/`, `scripts/update-room-server.sh`): room server runs as a second service on the shared Oracle VM (same Caddy,
  like Zero Reign) at `nearmiss.duckdns.org`; the client stays on Vercel (`near-miss-ten.vercel.app`). `.env.production` bakes in
  `VITE_ROOM_URL`; local dev, LAN and `npm start` still use the page's own `/ws`; `?server=host` overrides. `/health` now reports commit,
  uptime, rooms and players. `ALLOWED_ORIGIN` takes a comma list. **Not deployed yet**: needs the `nearmiss` DuckDNS name and one run of the
  script (see `deploy/README.md`). Do not advertise the Online tile until `/health` answers.
- **Athlete identity** (`src/athlete-id.mjs`): no names, no stats. Profile screen has the picker: look (one of the six models), personal accent
  (8 swatches, never a team hue), number 0-99. Bots get deterministic numbers unique per team and avoid the human's look. Tags, rosters, the
  tag feed and mood callouts now show the number (`#23`) in the accent colour instead of the playstyle name (the style glyph and mood badge stay).
  Online: identity rides on create/join and every snapshot (`ident`), so opponents see your look and number. Accent only colours the number chip.
- **Load weight**: athlete GLBs 35 to 22 MB (WebP textures, `EXT_texture_webp`), court textures 34 to 7.7 MB (WebP, albedo 2048, others 1024),
  `dist` 73 to 34 MB, three.js split into its own chunk, `vercel.json` cache headers. Rebuild with `python3 scripts/optimize-assets.py athletes|textures`
  (athletes read `art/characters/rigged`). Not done: the 18 animation clips are duplicated in every athlete GLB (about 1.5 MB each), meshopt.
- **GAP 2, Elimination catch-out**: a clean catch of a live throw eliminates the thrower for the round (`catchOut` in `sim.mjs`). Elimination only;
  pass interceptions and other modes unchanged. Feed reads `# CAUGHT #`. Check with `npm run balance` and by feel: bots catch, so rounds may shorten.
- **GAP 4, colour-blind**: teams carry a shape everywhere a team colour appears in the HUD (triangle = team 0, square = team 1: score strip, rosters,
  tag pips, feed, results) and Settings > Accessibility > Team colours offers Blue/Orange (differs in lightness as well as hue). Applies at the next
  match. Not covered: venue signage and floor gates still use the standard hues.


## v0.21 broadcast update (Dec 2026, `claude/broadcast-update`)
- Catch: a whiffed catch locks the hands for `CATCH_RECOVERY` (0.85 s). Feint cooldown is visible; every action icon sweeps.
- Release: floor ring and light column on the athlete in the perfect window (`src/release-tell.mjs`); throw-type strip on change.
- Highlights: common plays are worth less, no type fills the reel; the list reads in match order.
- Controller: tutorial cards and Quick Setup are D-pad drivable (View/Share skips a step).
- Front end: title screen that holds for the roster (`src/title.mjs`), landscape home hub, wide sub-screens (`src/front.css`).
  Type is Big Shoulders Display + Barlow Semi Condensed (`src/type.mjs`), menus and arena boards alike. Near Miss Display is retired
  (file left in `public/fonts`).
- Spectate opens full match setup; open drills pick their court; tutorial adds launch pads, throw types, feint, rival styles;
  Settings has soundtrack choice and session-only local tracks (`public/audio/music/tracks.json` is still empty).
- Automated runs skip the title screen (`__NM_LITE` / `__NM_NO_INTRO`); set `__NM_TITLE` to test it.
- `npm run balance` prints side wins, throw and highlight mix, and catch-habit outcomes from seeded headless matches.

### v0.22 progression pass
- Circuit stages have four medals each plus a saved best rank (`src/objectives.mjs`); cosmetic unlocks (ball finish, callsign) come from
  medals, wins and matches (`src/cosmetics.mjs`). Thresholds are placeholders: calibrate from the playtest log.
- Playtest log (`src/session-log.mjs`): Settings and the match report have Copy Playtest Log. The sim now counts throws and hits by
  throw type (`state.mix`) and hits taken (`stats.taken`).
- Name tags fade when an incoming Skip's touchdown ring would sit under them. Cover still hides a ring behind it.
- Not done: rival dossiers, Season/recruit loop, rival memory, local couch play, a real-GPU and real-controller pass.

### v0.23 social and retention pass
- **Room loop** (`server/rooms.mjs`, `server/index.mjs`, `src/social.mjs`, `src/main.mjs`): players have a display name (cleaned, 16 chars,
  saved in `near-miss-name`), the results screen has Rematch (needs both players; the server restarts the same room with the same
  options and seats) and six preset quick-chat lines with a 1.2 s per-player rate limit. No free text on purpose. Rooms now live
  180 s after a match ends so there is time to rematch. Protocol additions: `name` on create/join, `lobby.you`, `lobby.members[].name/rematch`,
  `rematch` and `chat` messages, `rematchStart` and `chat` events. `VERSION` is unchanged (additive). Quick chat is not wired to a
  key during play (Z, X, C, V are taken); it is on the results screen and shows as a feed in the corner.
- **Profile** (`src/profile.mjs`, home tile Profile): career totals, a record against each named opponent (the six Circuit rivals and
  any human met in a private room, capped at 40), 16 trophies derived from the data, and a profile code (`NM1-` plus checksum) that
  moves progress, unlocks and records between devices. The code is not an account and is trivially editable, so nothing competitive
  may rely on it. Import replaces local data after a confirm press.
- **Daily challenge** (`src/daily.mjs`, home tile Daily): one 1v1 per local calendar day, picked from the date (court, opponent
  temperament, difficulty 1 or 2, bot seed). Three objectives (win, take 2 hits or fewer, reach 500 style), best attempt kept per day,
  streak counts days played, win or lose. The results screen has a copyable share string (date, court, opponent, result squares).
  No server involved, so no leaderboard. Thresholds are placeholders.
- Tests: `tests/room-loop.test.mjs` (includes a real server with two WebSocket clients), `tests/profile-daily.test.mjs`. A two-browser
  run (create, join, play to the end, chat, rematch, both back in play) passed against the real server.
- **Hosting is still undecided.** The room server needs a long-lived WebSocket host (Vercel cannot serve it). Until it is hosted,
  Online only works against a locally run `node server/index.mjs`, and the Online tile should not be advertised to testers.
- Not done: tournament mode and custom teams with friends (needs more than two humans per room, spectators, a bracket), rival dossiers,
  more cosmetic slots, ranked play, accounts, seasons.

### v0.23.1 HUD readability pass
- Move/throw icons sit bottom-right over HP and Focus (they covered the player's own athlete).
- Rosters start below the pause button and fit full style names; the court tag has a backing.
- Distant name tags collapse to a team + style chip, coloured by mood (`src/tag-layout.mjs`); the aim target stays full.
- Home tile subtitles wrap instead of truncating.
- Two six-court browser tests have longer timeouts (they only failed on slow software rendering).
- Next playtest: `docs/PLAYTEST-3.md`.

### v0.23.2 venue art pass (placeholder removal)
- Cover is now built as venue objects (shipping container, timber crate, rooftop HVAC, garage generator, stacked air blocks, concierge counter, luggage trunks) in `src/cover-models.mjs`, each held inside its collision footprint by `tests/cover-models.test.mjs`.
- Old block-out geometry removed; near-court architecture lives in `src/venue-dressing.mjs` and `src/venue-sets.mjs` (columns, parked cars, enclosed lobby with arched windows, parapet and water towers, lattice gantry).
- Wall net reduced to posts and two cables; the wide glowing floor band is now a thin line; court names in setup match the in-game names.
- Next art step (needs Meshy credits and an okay): one generated hero landmark per venue.

### v0.23.3 Watch mode finale
- AI-vs-AI matches (Watch, not Cup fixtures) play the freeze and the decisive replay, skip the on-court celebration, then the results
  card counts down 6 s (`WATCH AGAIN · n`) into the next match. Any key, click, wheel or gamepad button cancels the countdown and
  keeps the results up (`WATCH_NEXT`, `tickWatchNext` in `src/main.mjs`). Reduced motion and `__NM_NO_FINALE` skip all of it.
- No per-athlete stats exist for spectated matches, so the card shows the existing aggregate hits/dodges/catches; an MVP line needs sim tracking first.
- Tests: two cases at the end of `browser-tests/cinematics.spec.mjs`.

### Open
- **Rebalanced (was open):** default 3v3 had Crimson beating Cyan about 5:1 because of which styles each side drew. The court
  has no side bias (identical squads split evenly). Cause: the AI lobbed too often (Sniper 22-44 vs All-Rounders) and Skip was
  over-used by close-range styles. Lobs now need cover, Predator and Counterpuncher are trimmed, and `DEFAULT_SQUADS` in `sim.mjs`
  gives both sides equal strength. Default squads now split 49/44, 54/54 and 51/58 (Cyan/Crimson) at sizes 2, 3 and 4.
  Re-check with `npm run balance -- 60 classes`. Skip was retuned (speed 24, floor .72, limit 4: 88% to 56% against Drive) and the
  ladder sits at 44-61% (noise about 7%). Style glyph, mood badge, mood callouts and a Skip touchdown ring (`src/tells.mjs`) are in;
  playtest by feel before adding any player-facing stat.
- Mashing catch still cuts hits taken by about 40% (never 2.6, mash 1.6, timed 0.05 per 90 s). Raise `CATCH_RECOVERY` if that feels cheap.
- Classes are AI behaviour only; no athlete stats exist in this repo. Awaiting the design doc before adding any.
- Not done: athlete identities, announcer, soundtrack files, real-controller and real-GPU playtest.

## v0.20 playtest-response pass (Dec 2026)
- Tutorial: 13-step calm onboarding (`src/tutorial.mjs`, preset `tutorial`), reached from first-run setup and the home menu.
- Movement: strafe 80% / backpedal 60% speed, sprint forward-only, slide forward-only, dive rebuilt (leap, air dive, prone + get-up).
- Rig: hover fixed (full hip height + sole grounding), orientation warping, speed-matched cadence, reversed run for backpedal, procedural dive pose.
- Ball 26 cm (sim `BALL_R`), loose balls true to scale with floor ring. Lock-on chevron, hit-stop, tag feed, NEED FOCUS feedback.
- Fonts: Saira + Anybody via Fontsource. Controls: Shift sprint, C crouch/slide, X dive, F evade, RMB/G catch, Tab pass (one-time migration).
- Venues: Switchyard and Skyline signature sets; per-court light scale reset. Dev rig panel only with `?dev`.
- See `docs/PARITY-AUDIT.md` for the remaining ranked gaps (centre-line rule is the open design call).

## UI branch handoff (merged in v0.20)

## State
- 264 unit tests (`npm test`), build clean. `npm run test:browser`: 20/20 (Dec 2026). Browser tests run in lite mode
  (`window.__NM_LITE`: no post/shadows/crowd/props, half resolution) because software-rendered Chromium runs ~1 fps on the full
  scene; smoke tests also set `__NM_NO_INTRO`/`__NM_NO_FINALE`, and `cinematics.spec.mjs` covers those flows with them on.
  Set `CHROME_PATH` if Playwright's bundled browser is missing.
- Quality: Auto drops to the LOW detail tier only when resolution is already floored and frames still miss; Performance =
  LOW (no props, half crowd, no bloom/MSAA, 1024 PCF shadows; cel ink kept). FPS DISPLAY shows fps, scale, calls, tris, tier.
- Next playtest checklist: `docs/PLAYTEST-2.md`.
- Not yet playtested on a real controller. Simulated pad (Playwright) covers menu nav, A/B, Reflex Lab picker and match start only.

## UI release-polish pass (ui/release-polish, art/ui-assets, ui/assets-wired)
- Home fits 720p; compact pause card (Resume / Controls / Settings / highlights / Main Menu); grouped Settings with toggle switches.
- Art pack wired (WebP, ~1 MB): wordmark logo, mode icons, court thumbnails, rank emblem + rival portrait on results (rank rule is a placeholder in `src/rank.mjs`), key-art boot splash, favicon.
- Near Miss Display typeface (`public/fonts`) for titles/scores; system sans for reading text.
- Matrix green (`--nm-green`) = skill moments only: Focus meter, style readout, near-miss flash and callout. Magenta = brand accent (logo). Cyan/Crimson = teams.
- Throw-type icon in the HUD card. Unused art: status icons (focus, lock, recovery, speed), vfx/near-miss-green strip.
- Browser tests repaired for the menu flow (15/15 locally); the experimental rig panel is now behind `?dev`.
- Not done: real-controller playtest, touch layout review of new screens, results screen on mobile.

## Done on this branch
- Gamepad layer, wide chase camera + target cam, HUD pass (bottom-right card, radar, scoreboard).
- Main menu: home (Quick Play / Custom Match / Reflex Lab / Watch / Online / Settings), game-mode cards, Reflex Lab drill picker, floating glass panel over the live arena, Esc/B back.
- Six venues, each with its own sky, atmosphere and geometry: Launch Court (night ring stadium), Switchyard (dusk container yard + crane), Skyline (rooftop night), Parking Deck (was Rebound Hall), Apex (daytime trampoline park), Hotel Lobby (was Crossline).
- Matrix mode toggle (Settings): code-rain screens, green neon, floor grid boot, near-miss glitch.
- Cel shading + ink outlines; procedural surfaces for 13 slots; 13 CC0 sets in `public/textures/` (see `CREDITS.md`, `docs/texture-qa/`). Loader supports albedo/normal/roughness and an optional mesh opacity map; failures fall back to procedural.

## Known gaps / next
1. **Lighting and materials pass** (deferred until character models arrive): no shadows, tone mapping, environment light or post today; toon materials flatten the CC0 normal/roughness maps. Plan: shadow-casting sun, contact shadows, per-venue env map, ACES/AgX, light bloom on emissives, PBR materials, tiered by the Quality setting. Needs a real-GPU perf check.
2. **Art direction decision:** Snowballz-style physically lit vs Speedball cel-shaded. Recommended hybrid: PBR lighting, thin outlines on characters only.
3. **Athlete models:** capsule-astronaut placeholders. Spec: skinned GLB, ~7.9k tris, 66 bones, 35 animations (from Crush the Carrier `docs/MODEL_SPEC.md`). Last on the list.
4. Visual weak spots: chase camera hides most of Launch Court's tiers and the foam pits/hoop/cars beyond the walls; `brass` is a steel surrogate (gold comes from the tint); display font + menu music missing; Google Fonts don't load in the offline test browser.
5. Possible: tight over-shoulder camera preset (Speedball), ice rink venue, snow/dust particles.

## Playtest checklist
- Controller: stick feel and deadzones, trigger/button mapping, rumble, target cam toggle.
- Menu by pad: every screen reachable and back-able; focus never lost.
- Each venue: readability of cover and pads, chase camera clipping, pass-hint vs threat text overlap.
- Matrix mode on/off, mid-match toggle, reduced-motion on.
- Performance on Medium/High on a real GPU.

## Repo notes
- Texture pack came from branch `art/cc0-arena-textures`; its one-shot publish workflows were intentionally not merged.
- Reference notes: Rocket League (arena feel, panels over live arena), Entropy Effect X, Speedball Legends (cel look), Snowballz (realistic winter, no HUD). Crush the Carrier is structure/energy inspiration only (no fonts/style). No "///" accents. Nike/Skyzone framing is a quality bar only; no brand assets.

# Near Miss · Playtest 4 (alpha candidate, about 25 minutes)

Branch `claude/playtest-build`. `git pull && npm install && npm run dev`. Settings > FPS Display on. Finish with **Copy Playtest Log** and paste it with your notes.

## Setup (2 minutes)
1. Profile: pick a look, an accent and a number. Does the screen feel good to use with keyboard and with a controller?
2. Start a Quick Play 3v3. Does your athlete read as yours at a glance? Do the other five read as different people?
3. Settings > Accessibility > Team colours: Blue / Orange, start a match. Can you tell the teams apart by shape alone?

## Play
1. **Elimination, two matches.** Catching a throw now puts the thrower out. Does it feel earned? Do bots catch too often, or too rarely?
2. **Quick Play, two matches** and **Rival Circuit stages 1 to 3**, as in Playtest 3 (`docs/PLAYTEST-3.md`).
3. **Online, once** against a friend (needs the room host live: `curl https://nearmiss.duckdns.org/health`). Does your friend see your look and number? How does input feel at your real distance?

## Calls to make
- Tags and rosters now show numbers instead of playstyle names. Is anything you used to read from the name missing?
- Catch-out: keep, soften (only in some rounds), or drop?
- Load time from a cold cache on the MacBook and the GTX 1080 PC (title screen to menu).
- FPS line on both machines.

# NEAR MISS: Game Design Document

Version 0.21 (Dec 2026). This is the reference for what the game is and why. It was reconstructed from the code, `docs/` and
the playtest conversation, because no earlier design document exists in the repo. Where something is a decision, it is said
plainly. Where it is only an idea, it sits under **Open design questions**. Numbers come from `src/` and from seeded
simulations (`npm run balance`); if code and this document disagree, the code is right and this document is stale.

## 1. The game

An original third-person arcade dodgeball game for desktop browsers, played with keyboard and mouse or a controller. Teams
of one to four athletes throw, dodge and catch on trampoline-assisted courts. It should read as a produced sport, in the
way a broadcast does, not as a prototype.

**Platform:** desktop browser. Mobile is out: the controls are too rich for touch (decided Dec 2026).
**Offline first:** every mode runs locally against AI. Private rooms exist as an alpha.
**Tech:** Three.js and Vite. The rules live in a renderer-independent simulation (`src/sim.mjs`, 120 Hz) so they can be tested,
simulated headlessly and, later, run on a server.

### Pillars

1. **Reading beats reflex.** You win by seeing the throw coming, not by twitch speed alone. Catching is a read, not a
   button to mash.
2. **Every action has a tell.** The release window, cooldowns, windups and the thrower's style are visible before they
   matter.
3. **Style is a score.** Near misses, catches and trick shots feed Focus and the style score, and the camera rewards them.
4. **Personality, not stats.** Athletes differ in how they play and how they handle pressure, never in hidden speed or
   damage numbers. The same rules apply to everyone.
5. **A sports broadcast.** Title, menus, in-arena boards, announcers (planned) and music should feel like a sports company
   made them.

## 2. Core rules

- **Court:** two halves. Each team stays on its own side (a small centre gap separates them). Survival is the free-for-all
  exception.
- **A hit** sends the target out for 2 seconds, then they respawn. In Exhibition the thrower's team scores a point.
- **Ball pool:** the number of balls is finite (2, 4, 6 and 6 for team sizes one to four). A ball that is not caught lands on
  the floor and any athlete on that side can pick it up. This follows competitive tournament dodgeball.
- **Catch:** a short window (0.36 s). A miss locks your hands for 0.85 s, so mashing costs more than it gains. A good catch
  puts the ball in your hands, scores 150 style and refills part of Focus.
- **Feint:** fakes a release. 1.2 s cooldown on every feint, shown on the action bar.
- **Pass:** teammates can pass the ball. A pass that is caught by a teammate counts as an assist and can be returned.
- **Near miss:** a throw that passes close to you scores style: 100 points, 200 if within 1.05 m, 300 if within 0.75 m
  ("perfect"). It also fills Focus and triggers bullet time.
- **Focus:** a shared meter. Near misses (+0.17) and catches (+0.3) fill it; evades, slides and dives spend it. A throw made
  right after a near miss or catch is a counter-throw, which earns extra style in Untouchable.
- **Evasions:** side evade, back evade, dive, slide, duck, lean and jump. Launch pads on the courts throw you into the air
  for aerial throws and dodges. Posture (duck, lean, bend) is continuous, not a toggle.

### Throws

Five families, cycled with one button. A precision release in the perfect window (about 0.54 to 0.72 s of charge) is shown on
the floor and by a light column on the athlete.

| Throw | Speed | What it is for |
|---|---|---|
| Drive | 29 | Straight and fast. The default. |
| Curve | 24 | Controllable spin. Bends around a dodge. |
| Skip | 24 | Bounces low off the floor. Hard to duck; the touchdown ring on the floor shows where it lands. Retuned in v0.22 (was speed 26, 88% against Drive; now 56%). |
| Lob | 17 | A slow arc. Gets over cover. Easy to see coming. |
| Bank | 27 | Rebounds off a wall. Trick shot. |

### Controls

| Action | Keyboard and mouse | Controller (Xbox / PlayStation) |
|---|---|---|
| Move, aim | WASD, mouse | Left stick, right stick |
| Throw (hold to charge, release to throw) | Left mouse or R | RT / R2 |
| Choose throw type | 1 to 5 | Y / triangle cycles |
| Flip curve direction | Y | View / Share |
| Jump | Space | A / cross |
| Evade | F (Q and E for left and right) | B / circle |
| Catch | Right mouse or G | X / square |
| Feint | V | LB / L1 |
| Pass | Tab | LT + feint |
| Slide | C while running | R3 |
| Dive | X | LT + evade |
| Duck | Hold C | LT / L2 |
| Bend | B | RB / R1 + stick |
| Sprint, walk | Shift, Alt | L3 |
| Target camera, switch shoulder | Z, T | Unbound by default |

All keyboard bindings and most pad buttons can be rebound in Settings.

## 3. Modes

| Mode | Rule |
|---|---|
| Exhibition | Score tags in a respawning team match. First to 12 or the highest score at 180 s. |
| Elimination | One hit and you are out. Win two rounds (best of five). |
| Last Athlete Standing | Six athletes, free for all, one life each. |
| Untouchable | Score style only (evasions, catches, trick shots). First to 1500. |
| Rival Circuit | Six one-on-one duels against the six styles. Progress is saved. |
| Reflex Lab | Practice against repeatable projectile feeds. Court is your choice on open drills. |
| Cup | Local tournament of four squads. |
| Spectate | Watch AI against AI with the full match setup. |
| Private rooms | Online alpha. |

**Rival Circuit** (one duel each, first to 4, 120 s):

| Stage | Rival | Court | Temperament | AI level |
|---|---|---|---|---|
| The Long Game | Sniper | Launch Court | ace | 0 |
| Vertical Limit | Acrobat | Apex | showboat | 0 |
| False Signal | Trickster | Parking Deck | wildcard | 1 |
| Return to Sender | Counterpuncher | Switchyard | steady | 1 |
| No Breathing Room | Predator | Hotel Lobby | madman | 1 |
| The Complete Athlete | All-Rounder | Skyline | ace | 2 |

**Objectives and medals (v0.22).** Each stage has four medals, kept once earned, so a stage can be replayed for the ones missing.
The best match rank (S to D) is saved per stage too. Code: `src/objectives.mjs`.

| Medal | Earned by | Thresholds, stage 1 to 6 |
|---|---|---|
| Win | Winning the duel | n/a |
| Clean | Winning while taking few hits | at most 2, 2, 2, 1, 1, 1 |
| Style | Reaching a style score (a win is not needed) | 500, 600, 700, 800, 900, 1000 |
| Signature | A task that matches the rival | see below |

Signature tasks: Sniper, catch 2 throws. Acrobat, hit 2 times from the air. Trickster, hit with a Curve or a Bank. Counterpuncher,
land a counter-throw. Predator, slide or dive 3 times. All-Rounder, hit with 3 different throw types. **All thresholds are first
guesses**; calibrate them from the playtest log (section 10).

**Unlocks (v0.22).** Cosmetic only, in line with pillar 4. A ball finish recolours the seam accent; a callsign is a title shown on the
results card. Both are chosen in Settings. Code: `src/cosmetics.mjs`.

| Kind | Unlocks |
|---|---|
| Ball finish | Standard; Ice at 2 medals; Gold at 6; Ember at 10; Void at 16; Chalk at 10 wins |
| Callsign | Rookie; First Blood (1 win); Regular (25 matches); Closer (3 stages cleared); Untouched (1 clean medal); Stylist (3 style medals); Complete Athlete (all 6 cleared); Perfectionist (all 24 medals) |

Wins and matches count in every mode, so players who never touch the Circuit still unlock things. Nothing gates a mode, court or style.

## 4. Athletes: style, temperament and mood

This is the core of the design. Two independent layers, kept separate on purpose, sit on top of identical physics.

- **Style (class)** is *how an athlete plays*: where they stand, what they throw, how they avoid.
- **Temperament** is *how they handle the match*: risk, discipline, loyalty, composure.

The human player has neither. A human is always a free choice.

### 4.1 The six styles

Source: `PROFILES` in `src/ai.mjs`. Each value is a 0 to 1 weight (range is the preferred distance in metres).

| Style | Range | Catches | Counters | Moves like | Throws |
|---|---|---|---|---|---|
| Sniper | 17 | .42 | .55 | Stays back, ducks and leans (manual .9), rarely slides | Drive; a lob only over cover |
| Acrobat | 10 | .24 | .50 | Pads (.95), jumps (.95), slides and dives, strafes | Drive, Skip; a lob over cover |
| Trickster | 13 | .35 | .80 | Feints a lot (.65), strafes, ducks and leans | Curve, Bank, Skip, Drive |
| Counterpuncher | 11 | .70 | .80 | Invites the throw, catches, throws back | Drive, Skip; a lob over cover |
| Predator | 6 | .45 | .72 | Closes distance, slides (.95) and dives (.9) | Mostly Drive, rare Skip |
| All-Rounder | 12 | .65 | .82 | Does everything; the only style that adapts | All five throws |

**Adaptation.** Only the All-Rounder rewrites its own plan, from what it has *seen* in the last moments: a rival who keeps
catching gets curves and banks; one who keeps dodging gets skips and lobs; a long exchange moves it back. Every style also
changes its throw choice against a rival it has seen duck, catch or dodge repeatedly. Adaptation never reads the player's
current input, only completed, visible actions.

**The rule for lobs.** The AI throws a lob only when the target is behind cover. A lob is slow and easy to see, so it is
a tool for a reason, not a habit. This is deliberate and is covered by `tests/squads.test.mjs`.

### 4.2 The six temperaments

Source: `TEMPERAMENTS` in `src/strategy.mjs`. Values are 0 to 1.

| Temperament | Risk | Discipline | Solidarity | Recovery | Motivation |
|---|---|---|---|---|---|
| steady | .50 | .82 | .65 | .75 | Victory |
| madman | .91 | .30 | .35 | .45 | Dominance |
| coward | .15 | .75 | .40 | .40 | Survival |
| wildcard | .65 (swings) | .38 | .48 | .55 | Discovery |
| showboat | .76 | .42 | .40 | .60 | Expression |
| ace | .38 | .96 | .75 | .90 | Mastery |

Temperament changes how much an athlete risks, how long they hold a lead, whether they back a hurt teammate, and how fast
they recover from a bad moment. It does not change speed, aim or damage.

### 4.3 Mood

Each athlete has live confidence and frustration. Results move them (a hit or catch raises confidence; being hit raises
frustration, faster for low-recovery temperaments). They map to a mood that changes risk and feint use:

| Mood | When | Effect |
|---|---|---|
| Composed | Default | None |
| Flow | High confidence, low frustration | A little riskier, feints more |
| Clutch | High pressure, high discipline | Slightly riskier, fewer feints |
| Apprehensive | Pressure, low confidence, cautious | Much less risk |
| Tilt | High frustration, poor recovery | Much riskier, far fewer feints |
| Complacent | Ahead, confident, undisciplined | Riskier, many more feints |

### 4.4 Relationships

Teammates track trust and chemistry (passes, crossfire and covered hits raise them; being tagged lowers trust). The team
chooses a field leader from contribution, trust and confidence, assigns roles (Protector, Anchor, Initiator, Flanker,
Closer) and protects or chases a lead as the clock and score demand. Opponents track respect, rivalry and grievance, which
bias who an athlete targets.

### 4.5 Design stance on stats

Raw attribute stats (speed, power, reach) are **not** planned, and the evidence supports that.

- Behaviour alone already produced large strength gaps (a style winning or losing 70% against the same opponent). Adding
  numeric stats would multiply the tuning surface and the chance of a dominant build.
- Stats make every throw and dodge feel different between athletes, which undermines pillar 1: a player cannot learn a
  timing that transfers to the next match.
- Visible personality is better theatre. A rival who tilts, shows off or clutches is something a viewer can see and a player
  can exploit, and it gives each athlete a story.

What the athletes should gain instead is *more legible* personality: stronger tells per style, mood reactions on screen and
in the announcer, and adaptation beyond the All-Rounder. If stats are ever added, they should be small, cosmetic-adjacent
(for example stamina recovery) and shown openly before a match.

### 4.6 The six athletes and the six styles

The six concept sheets (`art/characters/`) map one to one to the six styles. Names, back-stories and intros are not decided.
Keep the style names as the internal identifiers; give the athletes their own public names when they are written.

## 5. Difficulty

Three AI levels (`AI_LEVELS`). They change *perception and reaction*, never damage or projectile speed.

| Level | Think | React | Notice | Aim error | Windup | Defence |
|---|---|---|---|---|---|---|
| 0 | .27 s | .21 s | .43 | 2.0 | .57 s | .48 |
| 1 | .17 s | .14 s | .58 | 1.0 | .43 s | .76 |
| 2 | .10 s | .085 s | .73 | .42 | .34 s | .94 |

## 6. Courts

Six venues, each with its own look. Half-width by half-depth, in metres.

| Court | Size | Pads | Cover | Character |
|---|---|---|---|---|
| Launch Court | 13 × 19 | 5 | 2 | The default. Open bowl. |
| Switchyard | 15 × 20 | 6 | 3 | Staggered cover, lots of lanes. |
| Skyline | 12 × 23 | 4 | 2 | Long and narrow. Rooftop towers. |
| Parking Deck | 9 × 16 | 2 | 2 | Tight, covered, high pads. |
| Apex | 17 × 18 | 4 | 2 | Trampoline park. Big air. |
| Hotel Lobby | 16 × 21 | 4 | 4 | Heavy cover. Close-range game. |

Art direction is in `docs/ART-DIRECTION.md`: sunlit sport, cel and ink, violet bounce, readable colour (cyan and crimson for
teams, magenta swoosh as the brand mark, green only for perfect timing).

## 7. Presentation

- **Title:** a wordmark whose magenta swoosh is the loading bar. It holds until the athletes have loaded, then asks for a key.
- **Home:** a landscape hub of tiles (Quick Play, Custom, Reflex Lab, Online, Tutorial, Watch, Controls, Settings) with the
  athletes behind it. Narrow screens fall back to a column.
- **Type:** Big Shoulders Display for headlines, scores and arena boards; Barlow Semi Condensed for interface text. The same
  families run in the menus and on the in-arena jumbotron and side boards.
- **Tutorial:** 17 cards: move, aim, sprint, jump, launch pads, throw, hit the target, power release, throw types, feint,
  evade, duck, catch, slide, dive, focus, know your rivals. Fully usable on a controller.
- **Highlights:** the post-match reel favours rarer plays, so one type (such as the give-and-go) cannot fill it.
- **Sound:** procedural 172 BPM underscore as the fallback, recorded crowd and impact layers, and soundtrack slots for
  menu, match and final-minute tracks (`public/audio/music/tracks.json`, empty today). Settings has a track chooser and
  session-only local tracks.
- **Tells (v0.22):** each name tag shows a style glyph and, when it matters, a mood badge (Flow, Clutch, Apprehensive, Tilt,
  Complacent). Mood changes raise a short callout ("Acrobat is on tilt") with a per-athlete cooldown, and the rival readout lists
  the rival's mood. An incoming Skip draws a pink ring on the floor at each touchdown that closes as the ball arrives (static
  under reduced motion). Code in `src/tells.mjs`, tests in `tests/tells.test.mjs`.
- **Announcers:** not started.

## 8. Balance reference

All numbers are from seeded headless AI matches (`npm run balance`). Re-run them after any rules or AI change.

**Class ladder:** three of a style against three All-Rounders, sides alternating, draws count half. Target: every style
between 40% and 60%.

| Style | Before v0.21 rebalance | After |
|---|---|---|
| Sniper | 22 W – 44 L (about 33%) | 49% |
| Acrobat | 31 – 32 | 51% |
| Trickster | 44 – 19 | 46% |
| Counterpuncher | 46 – 25 | 58% |
| Predator | 52 – 20 | 56% |
| All-Rounder | reference | 51% (mirror, so about 50%) |

What changed: the AI lobbed too often (the Sniper threw a lob a quarter of the time), and Skip is so strong that styles
leaning on it dominated. Lobs now need cover, Predator uses Skip rarely, and Counterpuncher's catching is trimmed.

**Skip retune (v0.22).** Skip used to win 88% of Skip-only against Drive-only matches, and a Predator went from 48% with no
Skips to 69% with a quarter of its throws as Skips. Speed 26 to 24, floor bounce .88 to .72 and limit 5 to 4 brought it to 56%
against Drive, and the class ladder (three of a style against three All-Rounders) then landed every style between 44% and 61%.
That is a single seed set, so read it as plus or minus 7%. Tune with speed, not `floor`: the floor value has a cliff between
about .68 and .70 where the ball stops reaching the target on its second bounce. Skip also gets a floor ring (section 7), so a
player can read its line.

**Temperaments** (before the lob change, so the direction matters more than the exact numbers): madman and showboat add
about +0.4 goals per match against a steady squad; ace is about -0.45, coward and wildcard about -0.2. Temperaments shift
results far less than style does.

**Default squads.** Both sides should be worth the same at every team size. `DEFAULT_SQUADS` in `src/sim.mjs`:

| Seat | Cyan style / temperament | Crimson style / temperament |
|---|---|---|
| 1 | Sniper / steady | Trickster / steady |
| 2 | Predator / madman | Counterpuncher / showboat |
| 3 | Acrobat / coward | All-Rounder / wildcard |
| 4 | Trickster / ace | Sniper / coward |

Before, a default 3v3 had Crimson winning about 5 times in 6 (Cyan 8, Crimson 42 in 60 matches). The court has no side bias:
identical squads split evenly. Now, over 120 matches each: size 2 is 49 to 44 (27 drawn), size 3 is 54 to 54 (12 drawn),
size 4 is 51 to 58 (11 drawn). The human takes the middle seat (`floor(size / 2)`: seat 2 at sizes 2 and 3, seat 3 at size 4) and replaces that seat's athlete, so that style is unused in a normal match.

**Catching:** against a standing target, never catching takes 2.60 hits per 90 s, tapping four times a second takes 1.82,
mashing as fast as possible takes 1.58, and timed catches take 0.05. Mashing still helps a little; raise `CATCH_RECOVERY` if it
feels cheap.

### 3.1 Profile, daily challenge and private rooms (v0.23)

**Profile.** A local career card (matches, wins, losses, win rate, best streak, hits, evasions, catches, style, online matches), a
head-to-head record against each Circuit rival and each human met in a private room, and 16 trophies. Trophies are derived from the
saved data (never stored as separate truth), and the results screen announces new ones once. A profile code (`NM1-...`) copies progress,
unlocks and records to another device. It is a transfer aid, not an account: it can be edited, so it never feeds ranked play.
Code: `src/profile.mjs`.

**Daily challenge.** One 1v1 per local calendar day, fixed by the date: court, opponent temperament, difficulty (1 or 2) and bot seed.
Objectives: win, take 2 hits or fewer, reach 500 style. Retries are allowed and the best attempt is kept. The streak counts days
played, so a loss does not break it. Sharing is a text string (date, court, opponent, three result squares, hits, taken, style, streak).
Code: `src/daily.mjs`.

**Private-room loop.** Display names, a rematch that needs both players and keeps options and seats, and six preset quick-chat lines
(no free text, so no moderation burden). Code: `src/social.mjs`, `server/rooms.mjs`.

## 9. Open design questions

1. **Skip: playtest the retune.** Numbers are done (section 8) and a touchdown ring helps the defender. Check by feel that it is
   still worth throwing and still fair to duck.
2. **Style legibility: partly done.** Name tags carry a per-style glyph and a mood badge, the rival readout shows mood, and mood
   changes raise an on-screen callout. Still open: a stance or sound per style, and spoken play-by-play.
3. **Adaptation beyond the All-Rounder.** Cheaper and more visible than stats: let every style adjust one trait from what it has
   seen, and show it.
4. **Athletes.** Names, intros, colours and a roster order. The six concept sheets already exist; the style names stay internal.
5. **Announcers.** Play-by-play and colour, triggered by the existing highlight, mood and pressure events.
6. **Soundtrack.** Menu, match and final tracks. Direction: half-time stadium anthem for the menu (about 86 BPM); drum and bass
   or breakbeat at 170 to 174 BPM for matches, with space for catch and hit sounds; a final-30-seconds cut in the same key with
   risers.
7. **Real-device checks.** A real controller and a real GPU pass, which have not been done.
8. **Online.** Private rooms are an alpha. Public servers and matchmaking are out of scope for now.
9. **Circuit difficulty ladder.** Styles were rebalanced in v0.21. Playtest the six duels in order and retune the AI levels if
   the first stages now feel too hard or too easy.
10. **Single-player shape and the console target.** The long-term plan is consoles, with multiplayer as the main draw. The Circuit
    is a six-duel ladder, not a campaign, and that may be enough for a multiplayer-first game. If a single-player spine is wanted,
    the strongest candidate is a rival dossier: facing a rival unlocks a scouting card (temperament, how they tilt, which tell to
    watch), which rewards reading (pillar 1). Later options: recruiting beaten rivals into a squad in a Season mode, and rivals that
    remember which throws you favour. Open: local couch play (two or more humans on one screen), which consoles will expect.
11. **Tournament mode and custom teams with friends.** Proposed, not built. Needs rooms with more than two humans, a spectator seat,
    a bracket, and a decision on whether teams are named and persistent. Do this after Online is hosted and playtested with two
    players, since everything in it depends on the room loop being solid.
12. **Where the room server lives.** It needs a long-lived WebSocket host. Until that is chosen, Online is local-only.

## 10. How to check a change

- Playtest log: every finished match is recorded on the device (throws and hits by type, hits taken, moods, medals). Settings has
  Copy Playtest Log, and so does the match report. Paste it into notes to check "Skip feels strong" against real numbers.
- `npm test`: unit tests for the simulation, AI, modes and front end.
- `npm run balance -- 60`: AI against AI, throw mix, highlight mix and catch habits.
- `npm run balance -- 60 classes`: the class ladder in section 8.
- `npm run build` then `CHROME_PATH=... npx playwright test`: browser tests (slow under software rendering).

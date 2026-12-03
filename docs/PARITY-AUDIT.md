# NEAR MISS: sports-game baseline parity audit (v0.20)

Benchmark: what a player expects from any modern competitive sports/arena game, and from dodgeball games specifically
(Knockout City, Super Dodge Ball, Dodgeball Academia, Rocket League's UX standard). Status after the v0.20 pass.

Legend: **OK** already at baseline · **FIXED** brought to baseline in v0.20 · **GAP** still below baseline (ranked)

## 1. Onboarding and accessibility

| Baseline | Status | Notes |
|---|---|---|
| Calm, step-by-step tutorial before the first match | **FIXED** | New 13-step Tutorial (Launch Court, one stationary target, no clock, can't be tagged). Each step waits for the real action, celebrates, moves on. First-run setup now leads here; it's also on the home menu. |
| Key prompts that match the player's device and bindings | **FIXED** | Tutorial, Reflex Lab lessons and the controls sheet all resolve live bindings (keyboard, pad, touch). |
| Conventional keyboard layout | **FIXED** | Shift sprint, Space jump, C crouch/slide, left click throw, right click catch. Old saved bindings migrate once. |
| Refused actions explain themselves | **FIXED** | Evade/slide/dive without enough Focus now shows NEED FOCUS and flashes the meter instead of silently failing. |
| Reduced motion, remapping, invert Y, sensitivity, FOV | OK | |
| Colour-blind-safe team identity | **GAP 4** | Cyan vs crimson relies on hue. Add a shape cue (team chevrons/patterns on rings and roster) and a palette option. |

## 2. Movement and athlete feel

| Baseline | Status | Notes |
|---|---|---|
| Direction-dependent speed (forward > strafe > backpedal) | **FIXED** | Strafe 80%, backpedal 60%; sprint only applies moving forward. |
| Animation cadence matches ground speed; legs face travel | **FIXED** | Orientation warping (legs turn up to ~75° toward travel, spine counter-rotates to keep the aim line), backpedal uses a reversed run cycle, playback rate follows real speed. No more "walk animation at run speed". |
| Feet planted, no hovering | **FIXED** | Full vertical hip motion restored (it was scaled to 65%, lifting crouches and slides) plus per-frame sole grounding. |
| Slide only in a sensible direction | **FIXED** | Forward-only, at running pace, grounded. |
| Dive that reads as a dive | **FIXED** | Head-first leap from rest, at speed or once per airtime; prone landing and a get-up recovery. |
| Jump/trampoline launch | OK | |

## 3. Throwing, catching, readability

| Baseline | Status | Notes |
|---|---|---|
| Ball to human scale | **FIXED** | 26 cm ball (was 44 cm, and loose balls were drawn 1.7× bigger again). Collision radius matches the visual. Loose balls get a pulsing floor ring instead of being inflated. |
| Lock-on target indicator over the rival | **FIXED** | Chevron over whoever aim assist will target. |
| Incoming-threat warning | OK | Threat arrow + side/height callout. |
| Charge meter with a skill window | OK | Gold "RELEASE NOW" window. |
| Hit-stop on impacts | **FIXED** | 65–85 ms freeze on hits taken/given (off with reduced motion and online). |
| Catch timing feedback | OK / **GAP 3** | Successful catches celebrate; a missed catch attempt gives no "too early / too late" read. Add a whiff tell and a timing grade. |
| Ball pickup readability | **FIXED** | See ball scale row. |

## 4. Match presentation

| Baseline | Status | Notes |
|---|---|---|
| Broadcast scoreboard, clock, rosters | OK | |
| Tag/kill feed | **FIXED** | Team-coloured "X TAGGED Y" feed under the enemy roster. |
| Consistent typography | **FIXED** | Self-hosted Saira (UI) + Anybody (display); no system-font fallback, works offline. |
| No overlapping HUD/menu text | **FIXED** | Pause screen cleaned (stale key list removed, dev rig panel only with `?dev`), rival tag chip, portrait/landscape phone collisions, tutorial layout on short screens, lab start bar. |
| Venue art parity | **FIXED (partial)** | Switchyard and Skyline now have signature sets like the other courts (textured containers, rail spur, floodlight masts, lit-window skyline, rooftop dressing, team-colour light gates). Light level no longer leaks between courts. |
| Post-match flow (rematch, next steps, report) | OK | |
| Highlights/replay | OK | |

## 5. Rules and structure

| Baseline | Status | Notes |
|---|---|---|
| Halves / centre-line rule | **GAP 1 (design call)** | Real and Sky Zone dodgeball keep teams in their half; today athletes can cross. This is the single biggest "is it dodgeball?" question. Recommend: soft centre line (crossing allowed but a crossed athlete can't pick up balls or is "exposed": hits on them count double). Needs your call before it's built. |
| Opening rush for centre balls | OK | Finite ball pool racked on the centre line. |
| Catch = thrower out / teammate back in | **GAP 2** | Classic dodgeball rewards a catch by eliminating the thrower (Elimination mode) or returning a teammate. Elimination mode is the natural place. |
| Ranked/online matchmaking | GAP 5 | Private rooms only; fine for now. |

## Recommended next order
1. Decide the centre-line rule (GAP 1), then playtest a 2v2.
2. Catch rewards in Elimination (GAP 2).
3. Catch timing grade and whiff tell (GAP 3).
4. Colour-blind team cues (GAP 4).

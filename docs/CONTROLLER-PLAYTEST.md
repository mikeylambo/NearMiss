# Controller playtest (one page)

Desktop browser plus gamepad is the target platform. Run this once per pad family (Xbox, PlayStation, Switch Pro if you have one). Mark each line PASS / FEEL / BROKEN, then send the sheet back. "FEEL" means it works but you would change it.

Setup: open the build on a computer, plug in or pair the pad, press any button. Open **Settings > Controls** and confirm the glyphs match the pad family (A/B/X/Y, ✕/○/□/△, or Switch letters). Use `?dev` if you want the rig panel.

## 1. Detection and menus
- [ ] Pad detected without a refresh; first-run picks CONTROLLER by default
- [ ] D-pad and stick move focus through Home, Setup, Settings
- [ ] A/✕ confirms, B/○ goes back, nothing gets stuck on a hidden element
- [ ] Sliders and toggles change with left/right
- [ ] Unplug mid-match: the game pauses, reconnect resumes

## 2. Sticks
- [ ] No drift with the stick at rest (deadzone .16): the player stands still, the camera is still
- [ ] Slow creep reads as a walk, with no sudden jump at the deadzone edge
- [ ] Diagonals reach full speed
- [ ] Right-stick aim feels the same at the center and near the rim; tune the aim curve if not
- [ ] Sensitivity slider in Settings has a usable range at both ends
- [ ] Invert Y behaves as labelled

## 3. Triggers and throws
- [ ] RT hold charges, and the power meter fills smoothly (analog feel, not on/off)
- [ ] Release in the perfect window (about 0.54-0.72 s) reads clearly: "RELEASE NOW" and the pop
- [ ] Throw type cycles with Y/△; the HUD icon and text match
- [ ] Curve spin toggles with L3 and the direction arrow flips
- [ ] LT is held for crouch and does not fire by accident when charging RT
- [ ] LT + face button combos (dive, pass) trigger reliably under pressure

## 4. Defense and moves
- [ ] Sidestep, evade and dive are each distinguishable and reachable without moving your thumbs off both sticks
- [ ] Body lean on the D-pad is usable mid-fight
- [ ] Catch timing is learnable; X/□ is not too easy to hit by mistake
- [ ] Sprint on L3 does not collide with the spin binding (both are stick clicks): note which one you reach for

## 5. Feedback
- [ ] Rumble: hit, near miss and catch each feel different
- [ ] Haptics toggle in Settings actually turns it off
- [ ] Near-miss callout (green) is readable at couch distance

## 6. Rebinding
- [ ] Rebind one action, restart the page, and it persists
- [ ] Binding a taken button swaps or warns; it never leaves two actions on one button
- [ ] Reset to defaults works

## 7. Comfort (play a full 3v3 match)
- [ ] 10 minutes with no hand cramping
- [ ] You never needed the keyboard or mouse, including the results screen and rematch

## Send back
Pad model, browser and OS, the FEEL and BROKEN lines, and anything you reached for that wasn't there.

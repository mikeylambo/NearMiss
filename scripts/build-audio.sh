#!/usr/bin/env bash
# Builds public/audio from CC0 sources (see public/audio/CREDITS.md).
#   $1 = godot-crowd-sound samples dir (github.com/joepio/godot-crowd-sound, addons/crowd_sound/samples)
#   $2 = Kenney Impact Sounds Audio dir (kenney.nl, CC0)
set -euo pipefail
CROWD=$1; KEN=$2; OUT=public/audio; mkdir -p $OUT/crowd $OUT/fx
for f in cheer_loop chant_1 chant_4 goal_1 goal_3 ooh_1 roar_1 roar_2 roar_3 roar_4 surge; do
  ffmpeg -v error -y -i "$CROWD/$f.ogg" -af "loudnorm=I=-18:TP=-2" -ar 44100 -ac 2 -b:a 96k "$OUT/crowd/$f.mp3"; done
fx(){ ffmpeg -v error -y -i "$KEN/$1.ogg" -af "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-16:TP=-1.5" -ar 44100 -ac 1 -b:a 80k "$OUT/fx/$2.mp3"; }
for i in 0 1 2 3 4; do
  fx impactPunch_heavy_00$i hit$i; fx impactSoft_heavy_00$i body$i; fx impactSoft_medium_00$i bounce$i
  fx impactPlate_medium_00$i wall$i; fx footstep_concrete_00$i step$i; fx impactGeneric_light_00$i tick$i; done

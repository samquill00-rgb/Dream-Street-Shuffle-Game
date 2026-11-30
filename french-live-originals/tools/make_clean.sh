#!/bin/bash
# Rebuild tools/clean/ (mono float sources) from the raw phone files, then: python3 recipes.py [name ...]
# Needs numpy + scipy (the system /usr/bin/python3 has them). Renders land in tools/out/.
cd "$(dirname "$0")"; mkdir -p clean out; eval "$(grep -E '^(BAR|OUTS|GENTS)=' polish.sh)"
for pair in "143:BAR:french-bar-raw-rec143" "144:OUTS:french-outside-raw-rec144" "144:BAR:french-outside-raw-rec144" "145:GENTS:french-stairs-gents-raw-rec145" "145:BAR:french-stairs-gents-raw-rec145"; do
  IFS=: read n c f <<< "$pair"; ch="${!c}"
  ffmpeg -v error -y -i "../$f.m4a" -ac 1 -ar 48000 -af "$ch" -c:a pcm_f32le "clean/rec${n}_${c}.wav" && echo "clean/rec${n}_${c}.wav"
done
# 2026-11-30: Sam's recordings in the real Coach and Horses (26 Nov), for the Coach's own bar bed (recipes.py busy_bar).
# A lighter clean than the French's: no mains-hum notches (that hum was the French's), less top lift.
COACH="highpass=f=80:p=2,equalizer=f=200:t=q:w=1.2:g=-3,afftdn=nr=6:nf=-50:tn=1,equalizer=f=4000:t=q:w=1.0:g=4,highshelf=f=5000:g=8"
for pair in "170:coach-bar-raw-rec170" "171:coach-bar-gents-street-raw-rec171"; do
  IFS=: read n f <<< "$pair"
  ffmpeg -v error -y -i "../../coach-live-originals/$f.m4a" -ac 1 -ar 48000 -af "$COACH" -c:a pcm_f32le "clean/rec${n}_COACH.wav" && echo "clean/rec${n}_COACH.wav"
done

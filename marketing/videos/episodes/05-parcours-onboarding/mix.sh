#!/bin/bash
# Ep 05 audio mix: voice + bed + SFX aligned to visual peaks
# Run from: docs/marketing/videos/episodes/05-parcours-onboarding/

set -e

MUET="out/05-parcours-onboarding-muet.mp4"
VOIX="voiceover/fr-05-parcours-onboarding_clean.wav"
BED="audio/bed-music.mp3"
POP="audio/sfx-pop.mp3"
TICK="audio/sfx-tick.mp3"
SWOOSH="audio/sfx-swoosh.mp3"
DING="audio/sfx-ding.mp3"
IMPACT="audio/sfx-impact.mp3"
OUT="out/05-parcours-onboarding-FINAL.mp4"

# SFX peaks (ms) aligned to visual events:
#  6500 pop  - OBTENIR tap (App Store)
#  8000 swoosh - splash transition
#  8300 tick / 8680 tick / 9060 tick / 9440 tick / 9820 tick - onboarding slides
# 11700 pop  - Google button tap
# 13000 tick / 14100 tick / 15100 tick / 16000 tick / 17100 tick - profile steps
# 22000 ding - Niveau B1 pill pops
# 24700 impact - Home reveal + confetti
# 27800 pop  - tap Schreiben
# 28700 swoosh - home -> exercise transition
# 32100 pop  - COMMENCER tap

ffmpeg -y \
  -i "$MUET" \
  -i "$VOIX" \
  -stream_loop -1 -i "$BED" \
  -i "$POP" \
  -i "$TICK" \
  -i "$SWOOSH" \
  -i "$DING" \
  -i "$IMPACT" \
  -filter_complex "
    [1:a]adelay=400|400,volume=1.35,asplit=2[voice][voice_sc];
    [2:a]atrim=0:34,volume=0.18,afade=t=in:st=0:d=0.8,afade=t=out:st=33:d=0.8[bed_raw];
    [3:a]asplit=4[p1][p2][p3][p4];
    [p1]adelay=6500|6500,volume=0.6[pop1];
    [p2]adelay=11700|11700,volume=0.6[pop2];
    [p3]adelay=27800|27800,volume=0.6[pop3];
    [p4]adelay=32100|32100,volume=0.7[pop4];
    [4:a]asplit=10[t1][t2][t3][t4][t5][t6][t7][t8][t9][t10];
    [t1]adelay=8300|8300,volume=0.4[tk1];
    [t2]adelay=8680|8680,volume=0.4[tk2];
    [t3]adelay=9060|9060,volume=0.4[tk3];
    [t4]adelay=9440|9440,volume=0.4[tk4];
    [t5]adelay=9820|9820,volume=0.4[tk5];
    [t6]adelay=13000|13000,volume=0.45[tk6];
    [t7]adelay=14100|14100,volume=0.45[tk7];
    [t8]adelay=15100|15100,volume=0.45[tk8];
    [t9]adelay=16000|16000,volume=0.45[tk9];
    [t10]adelay=17100|17100,volume=0.45[tk10];
    [5:a]asplit=2[sw1][sw2];
    [sw1]adelay=8000|8000,volume=0.55[swoosh1];
    [sw2]adelay=28700|28700,volume=0.55[swoosh2];
    [6:a]adelay=22000|22000,volume=0.8[ding];
    [7:a]adelay=24700|24700,volume=0.7[impact];
    [pop1][pop2][pop3][pop4][tk1][tk2][tk3][tk4][tk5][tk6][tk7][tk8][tk9][tk10][swoosh1][swoosh2][ding][impact]amix=inputs=18:duration=longest:normalize=0[sfx];
    [bed_raw][voice_sc]sidechaincompress=threshold=0.05:ratio=8:attack=5:release=250:makeup=1[bed_ducked];
    [voice][bed_ducked][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=level_in=1:level_out=1:limit=0.95:attack=5:release=50,loudnorm=I=-14:TP=-1:LRA=11[mix]
  " \
  -map 0:v -map "[mix]" \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -shortest "$OUT"

echo "Final: $OUT"
ffprobe -v error -show_entries stream=codec_type,duration -of default "$OUT"

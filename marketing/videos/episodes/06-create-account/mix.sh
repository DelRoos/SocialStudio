#!/bin/bash
# Ep 06 audio mix - Parcours create-account (55s)
# Voix : 5 blocs (via WAV clean deja spliced 27s + silences), placee avec adelay 400ms
# Bed music sidechain-duck sous la voix
# SFX aligned to visual peaks (taps + transitions cles)

set -e

MUET="out/06-create-account-muet.mp4"
VOIX="voiceover/fr-06-create-account.wav"
BED="audio/bed-music.mp3"
POP="audio/sfx-pop.mp3"
TICK="audio/sfx-tick.mp3"
SWOOSH="audio/sfx-swoosh.mp3"
DING="audio/sfx-ding.mp3"
IMPACT="audio/sfx-impact.mp3"
OUT="out/06-create-account-FINAL.mp4"

# SFX timeline (ms) alignes aux 14 scenes :
#  2200 pop     - Tap iOS app icon (scene 1)
#  4800 tick    - Tap FR card (scene 2)
#  9000 swoosh  - onboarding slide 1 -> 2
# 12800 swoosh  - onboarding slide 2 -> 3
# 15900 swoosh  - slide 3 -> 4
# 18900 swoosh  - slide 4 -> 5
# 22400 swoosh  - slide 5 -> auth
# 25800 pop     - Tap Google (auth)
# 29400 pop     - Tap Roosvelt (Google picker)
# 32100 impact  - Willkommen popup pop + confetti
# 34600 pop     - Tap C'EST PARTI
# 39200 tick    - Tap EXAMEN tab
# 41800 tick    - Tap Lesen chip
# 43000 pop     - Tap COMMENCER first card
# 47800 pop     - Tap COMMENCER epreuve (bubbly)
# 52500 ding    - Tap answer (correct selected)
# 53500 impact  - Final CTA reveal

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
    [1:a]adelay=1500|1500,volume=1.35,asplit=2[voice][voice_sc];
    [2:a]atrim=0:56,volume=0.17,afade=t=in:st=0:d=1.0,afade=t=out:st=54:d=1.5[bed_raw];
    [3:a]asplit=6[p1][p2][p3][p4][p5][p6];
    [p1]adelay=2200|2200,volume=0.65[pop1];
    [p2]adelay=25800|25800,volume=0.6[pop2];
    [p3]adelay=29400|29400,volume=0.55[pop3];
    [p4]adelay=34600|34600,volume=0.7[pop4];
    [p5]adelay=43000|43000,volume=0.65[pop5];
    [p6]adelay=47800|47800,volume=0.7[pop6];
    [4:a]asplit=3[t1][t2][t3];
    [t1]adelay=4800|4800,volume=0.5[tk1];
    [t2]adelay=39200|39200,volume=0.5[tk2];
    [t3]adelay=41800|41800,volume=0.5[tk3];
    [5:a]asplit=5[sw1][sw2][sw3][sw4][sw5];
    [sw1]adelay=9000|9000,volume=0.5[swoosh1];
    [sw2]adelay=12800|12800,volume=0.5[swoosh2];
    [sw3]adelay=15900|15900,volume=0.5[swoosh3];
    [sw4]adelay=18900|18900,volume=0.5[swoosh4];
    [sw5]adelay=22400|22400,volume=0.55[swoosh5];
    [6:a]adelay=52500|52500,volume=0.7[ding];
    [7:a]asplit=2[imp1][imp2];
    [imp1]adelay=32100|32100,volume=0.75[impact1];
    [imp2]adelay=53500|53500,volume=0.6[impact2];
    [pop1][pop2][pop3][pop4][pop5][pop6][tk1][tk2][tk3][swoosh1][swoosh2][swoosh3][swoosh4][swoosh5][ding][impact1][impact2]amix=inputs=17:duration=longest:normalize=0[sfx];
    [bed_raw][voice_sc]sidechaincompress=threshold=0.05:ratio=8:attack=5:release=250:makeup=1[bed_ducked];
    [voice][bed_ducked][sfx]amix=inputs=3:duration=longest:normalize=0,atrim=0:55,alimiter=level_in=1:level_out=1:limit=0.95:attack=5:release=50,loudnorm=I=-14:TP=-1:LRA=11[mix]
  " \
  -map 0:v -map "[mix]" \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -shortest "$OUT"

echo "Final: $OUT"
ffprobe -v error -show_entries stream=codec_type,duration -of default "$OUT"

#!/bin/bash
# Synthesize the soundtrack, then loudness-normalise it for social media
# (-14 LUFS integrated, -1 dBTP) with a two-pass linear loudnorm.
set -e
cd "$(dirname "$0")/.."
python3 scripts/make_audio.py
IN=public/audio/soundtrack_raw.wav
OUT=public/audio/soundtrack.wav
STATS=$(ffmpeg -hide_banner -i "$IN" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$STATS" | python3 -c "import sys,json; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -hide_banner -loglevel error -y -i "$IN" -af "loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset)" -ar 48000 -c:a pcm_s16le "$OUT"
ffmpeg -hide_banner -i "$OUT" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|Input True Peak"

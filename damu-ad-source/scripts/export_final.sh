#!/bin/bash
# Final export:
#   1) Remotion renders lossless PNG frames
#   2) FFmpeg encodes H.264 High / yuv420p / BT.709 (TV range) + AAC 320k,
#      with +faststart for instant playback on social platforms.
#   3) The result is copied to "../ДАМУ МОНТАЖ/DAMU_TARGET_PREMIUM.mp4"
set -e
cd "$(dirname "$0")/.."
FRAMES=out/frames
rm -rf "$FRAMES"
npx remotion render DamuTargetPremium "$FRAMES" --sequence --image-format=png --concurrency=4 --log=error
FIRST=$(ls "$FRAMES" | head -1)
PATTERN=$(echo "$FIRST" | sed -E 's/[0-9]+\.png$//')
DIGITS=$(echo "$FIRST" | sed -E 's/^.*[^0-9]([0-9]+)\.png$/\1/' | tr -d '\n' | wc -c)
ffmpeg -hide_banner -loglevel error -y \
  -framerate 30 -i "$FRAMES/${PATTERN}%0${DIGITS}d.png" \
  -i public/audio/soundtrack.wav \
  -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p" \
  -c:v libx264 -preset slow -crf 15 -tune animation -profile:v high -level 4.2 \
  -x264-params "colorprim=bt709:transfer=bt709:colormatrix=bt709" \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 320k -ar 48000 \
  -r 30 -t 30 -movflags +faststart \
  out/DAMU_TARGET_PREMIUM.mp4
mkdir -p "../ДАМУ МОНТАЖ"
cp out/DAMU_TARGET_PREMIUM.mp4 "../ДАМУ МОНТАЖ/DAMU_TARGET_PREMIUM.mp4"
rm -rf "$FRAMES"
echo "Saved: ../ДАМУ МОНТАЖ/DAMU_TARGET_PREMIUM.mp4"

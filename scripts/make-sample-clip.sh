#!/usr/bin/env bash
# Makes the featured camera's sample clip and its poster: a synthetic top-down road scene drawn by ffmpeg.
# No recorded footage, so no faces, plates or government feed. Needs ffmpeg on PATH.
# Run: bash scripts/make-sample-clip.sh [output-dir]   (default: public/video)
#
# 640x360, 24 fps, 12 s, H.264 Main, yuv420p, no audio track, faststart. Loops seamlessly: every vehicle covers a whole
# number of 720 px laps (frame width + longest vehicle) in 12 s, so the last frame leads straight into the first.
set -euo pipefail

command -v ffmpeg >/dev/null || { echo 'ffmpeg not found on PATH' >&2; exit 1; }

OUT_DIR="${1:-$(dirname "$0")/../public/video}"
CLIP="$OUT_DIR/contoh-lalu-lintas.mp4"
POSTER="$OUT_DIR/contoh-lalu-lintas.jpg"
mkdir -p "$OUT_DIR"

W=640       # frame width
LAP=720     # width + longest vehicle (80 px), so a vehicle fully leaves before it re-enters
SECONDS_=12
SRC=''      # one colour source per vehicle
OV=''       # overlay chain: [bg0] -> [bg1] -> ... -> [bgN]
n=0

# vehicle <label> <width> <height> <colour> <y> <speed px/s, a multiple of 60> <offset px> <direction: 1 = left to right, -1 = right to left>
vehicle() {
  local x
  if [ "$8" = 1 ]; then x="mod($6*t+$7\\,$LAP)-80"; else x="$W-mod($6*t+$7\\,$LAP)"; fi
  SRC+="color=c=$4:s=$2x$3:r=24[$1];"
  OV+="[bg$n][$1]overlay=x='$x':y=$5:eval=frame[bg$((n + 1))];"
  n=$((n + 1))
}

# Four lanes. Vehicles sharing a lane share a speed, so they never overlap.
vehicle c1 72 34 0xc0392b 106 120   0  1
vehicle m1 26 12 0x2c3e50 117 120 200  1
vehicle c2 64 32 0xecf0f1 107 120 360  1
vehicle c3 80 34 0x2980b9 150  60 500  1
vehicle m4 26 12 0xd35400 161  60 150  1
vehicle c4 70 34 0x7f8c8d 199 180 200 -1
vehicle m3 26 12 0x8e44ad 210 180 500 -1
vehicle c5 74 34 0x27ae60 243  60  50 -1
vehicle m2 26 12 0xf1c40f 254  60 250 -1
vehicle c6 66 32 0x34495e 244  60 400 -1

# Verge, asphalt, kerbs, double yellow centre line, dashed lane lines, light sensor noise.
BG="color=c=0x5d6d5b:s=${W}x360:r=24:d=$SECONDS_"
BG+=",drawbox=y=100:w=$W:h=180:c=0x3b3f44:t=fill"
BG+=",drawbox=y=96:w=$W:h=4:c=0xbfc5c9:t=fill,drawbox=y=280:w=$W:h=4:c=0xbfc5c9:t=fill"
BG+=",drawbox=y=187:w=$W:h=3:c=0xe0b300:t=fill,drawbox=y=192:w=$W:h=3:c=0xe0b300:t=fill"
for i in $(seq 0 7); do
  BG+=",drawbox=x=$((i * 90 + 10)):y=145:w=45:h=3:c=0xdddddd:t=fill"
  BG+=",drawbox=x=$((i * 90 + 10)):y=238:w=45:h=3:c=0xdddddd:t=fill"
done
BG+=",noise=alls=6:allf=t[bg0];"

ffmpeg -y -loglevel error -filter_complex "${BG}${SRC}${OV%;}" -map "[bg$n]" -t "$SECONDS_" \
  -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 30 -preset veryslow -g 48 -movflags +faststart -an "$CLIP"
ffmpeg -y -loglevel error -ss 3 -i "$CLIP" -frames:v 1 -q:v 6 "$POSTER"

echo "Wrote $CLIP ($(wc -c <"$CLIP") bytes) and $POSTER ($(wc -c <"$POSTER") bytes)"

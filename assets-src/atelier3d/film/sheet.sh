#!/bin/bash
# sheet.sh sortie largeur fichiers…
o=$1; w=$2; shift 2; n=$#; c=${COLS:-3}
args=(); for f in "$@"; do args+=(-i "$f"); done
l=""; f=""; for ((i=0;i<n;i++)); do f+="[$i]scale=$w:-2[a$i];"; done
for ((i=0;i<n;i++)); do l+="[a$i]"; done
lay=""; for ((i=0;i<n;i++)); do x=$((i%c)); y=$((i/c)); X=0; for((k=0;k<x;k++)); do X="$X+w0"; done; Y=0; for((k=0;k<y;k++)); do Y="$Y+h0"; done; lay+="|$X_$Y"; lay="${lay%|_*}"; done
ffmpeg -v error -y "${args[@]}" -filter_complex "${f}${l}concat=n=$n:v=1:a=0,tile=${c}x$(((n+c-1)/c))" -frames:v 1 -q:v 3 "$o"

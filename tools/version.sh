#!/bin/sh
# Version setzen: tools/version.sh 0.46.1 22.12.2026  (js/config.js, index.html, f.html – alles auf einmal)
set -e; cd "$(dirname "$0")/.."
v="$1"; d="$2"; [ -n "$v" ] && [ -n "$d" ] || { echo "Aufruf: $0 x.y.z TT.MM.JJJJ"; exit 1; }
sed -i "s/^  version: '[0-9.]* · [0-9.]*'/  version: '$v · $d'/" js/config.js
sed -i -E "s/(app-version\" content=\")[0-9.]+/\1$v/; s/(\.(css|js)\?v=)[0-9.]+/\1$v/g" index.html f.html
sed -i "s/version: '[0-9.]*', antwortSek/version: '$v', antwortSek/" f.html

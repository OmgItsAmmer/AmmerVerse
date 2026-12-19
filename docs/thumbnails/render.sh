#!/usr/bin/env bash
# Renders every src/*.html thumbnail to a 1600x1000 PNG next to this script.
# Usage: bash render.sh            (all)
#        bash render.sh 01-kks     (one)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
PROFILE="$(mktemp -d)"
names="$@"
[ -z "$names" ] && names=$(cd "$HERE/src" && ls *.html | sed 's/\.html$//')
for n in $names; do
  src="$(cygpath -m "$HERE/src/$n.html")"
  out="$(cygpath -m "$HERE/$n.png")"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --window-size=800,500 --force-device-scale-factor=2 --virtual-time-budget=8000 \
    --user-data-dir="$(cygpath -m "$PROFILE")" --screenshot="$out" "file:///$src" 2>/dev/null
  echo "rendered $n.png"
done
rm -rf "$PROFILE"

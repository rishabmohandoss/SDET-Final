#!/bin/bash
# Moves the downloaded midterm code into the backup and restores the TripSmart code.
# Local files only; nothing is sent anywhere. Safe to run twice.
cd "$(dirname "$0")/.." || exit 1
b="$HOME/tripsmart-backup/midterm_2026-12-10/cloud_code"
if grep -q checkAllWeatherAlerts cloud/main.js; then
  mkdir -p "$b/cloud" "$b/public" || exit 1
  cp -p cloud/main.js "$b/cloud/main.js" || exit 1
  if [ -f public/index.html ]; then
    cp -p public/index.html "$b/public/index.html" || exit 1
    rm public/index.html
  fi
  git checkout -q -- cloud/main.js || exit 1
fi
echo "Midterm files saved in the backup:"
find "$b" -type f -exec wc -c {} +
if grep -q checkAllWeatherAlerts cloud/main.js; then echo "NOT RESTORED"; else echo "TripSmart code restored."; fi

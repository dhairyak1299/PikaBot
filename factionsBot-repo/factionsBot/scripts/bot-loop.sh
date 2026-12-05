#!/usr/bin/env bash
# Runs the bot and restarts it 30 seconds after it stops.
cd "$(dirname "$0")/.."
while true; do
  node utils/validate.js && node index.js
  echo "[$(date)] bot stopped, restarting in 30s"
  sleep 30
done

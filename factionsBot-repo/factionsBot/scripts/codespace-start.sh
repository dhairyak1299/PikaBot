#!/usr/bin/env bash
# Starts the bot in the background. Runs from .devcontainer/devcontainer.json
# every time the codespace starts.
cd "$(dirname "$0")/.."

if pgrep -f "scripts/bot-loop.sh" >/dev/null; then
  echo "Bot is already running. Logs: tail -f bot.log"
  exit 0
fi

nohup bash scripts/bot-loop.sh >> bot.log 2>&1 &
echo "Bot started. Logs: tail -f bot.log"

# Factions Bot

A Minecraft (1.8.x) Factions utility bot that you run from Discord: wall and buffer
checks, raid alerts, bank tracking, plus keyboard, mouse and GUI control of the bot.

## Local setup

1. Install Node.js 18 or newer.
2. Copy `config.example.json` to `config.json` and fill it in. Never commit `config.json`.
3. `npm install`, then `npm start`.

Settings are read from environment variables first and `config.json` second:

| Variable        | config.json key | Meaning                                   |
|-----------------|-----------------|-------------------------------------------|
| `DISCORD_TOKEN` | `botToken`      | Discord bot token                         |
| `MC_USERNAME`   | `username`      | Bot account name (cracked / offline mode) |
| `MC_PASSWORD`   | `password`      | In-game `/login` password                 |
| `MC_SERVER`     | `serverip`      | Server IP                                 |
| `BOT_PREFIX`    | `prefix`        | Discord command prefix (default `!`)      |

## GitHub Codespaces

1. Push this repo to GitHub. Keep it private, since the bot name and server end up in your logs.
2. Repo **Settings > Secrets and variables > Codespaces**: add `DISCORD_TOKEN`, `MC_USERNAME`,
   `MC_PASSWORD` and `MC_SERVER`.
3. **Code > Codespaces > Create codespace**. `.devcontainer/devcontainer.json` installs the
   dependencies and `scripts/codespace-start.sh` starts the bot every time the codespace starts.
4. Watch it with `tail -f bot.log`.

Limits to know about:

- A codespace stops after an idle timeout (30 minutes by default; you can raise it to a maximum of
  4 hours in GitHub **Settings > Codespaces**). The bot goes offline when the codespace stops, and
  it only starts again when you start the codespace.
- Free usage is a monthly quota of core-hours. Check **github.com/settings/billing** to see how
  much is left. When it runs out, codespaces stop until the next cycle unless you add a spending limit.
- GitHub describes the free quota as meant for side projects, not everyday work, so a bot that must
  be online around the clock belongs on a VPS or an always-on machine.

## Commands

`!help` lists everything. Control commands need the Discord Administrator permission.

| Command | What it does |
|---------|--------------|
| `!control` | Reaction remote (arrows, jump, turn, clicks, drop, GUI) |
| `!move <keys> [seconds\|hold]` | Hold keys, e.g. `!move w+ctrl 5`, `!move space`, `!move a hold` |
| `!stop` `!jump` `!sprint` `!sneak` | Release keys, jump, toggles |
| `!look <yaw> <pitch>` / `!look north` | Set the view (F3 angles: 0 south, 90 west, 180 north, -90 east) |
| `!turn <left\|right\|up\|down> [deg]` | Move the mouse |
| `!lookat <x> <y> <z>` | Look at a position |
| `!mouse <left\|right> [times]` | Left: hit or break what is in the crosshair. Right: use / open (shows the GUI) |
| `!hotbar <1-9>` `!drop [all]` | Number keys, Q |
| `!gui` `!gui auto on\|off` | Read the open GUI; auto-post every GUI that opens |
| `!click <slot> [left\|right\|shift\|middle\|drop]` | Click a slot in the open GUI |
| `!close` `!inv` | Close the GUI, list the inventory |
| `!status` `!players` `!say <text>` | Position and view, online players, chat |
| `!vanish` `!ftop` `!flist` `!weewoo` `!checked` ... | The original faction commands |

## Notes

- GUI slots are the numbers shown by `!gui`; they match the slot numbers in the Minecraft protocol.
- Everything that touches the game is driven by the server's rules. Movement or clicks that the
  server's anti-cheat dislikes can get the bot kicked.

## Credits

Built on the MIT-licensed factionbot-app by Brashive (see `LICENSE`).

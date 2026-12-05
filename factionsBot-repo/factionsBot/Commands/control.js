// Keyboard / mouse control of the bot from Discord. All of these are admin-only.
const Vec3 = require("vec3");
const control = require("../utils/control");

const KEYS = {
  forward: "forward", w: "forward",
  back: "back", backward: "back", s: "back",
  left: "left", a: "left",
  right: "right", d: "right",
  jump: "jump", space: "jump",
  sprint: "sprint", ctrl: "sprint", control: "sprint",
  sneak: "sneak", shift: "sneak",
};

const base = {
  type: "discord",
  category: "control",
  usesChat: false,
  sendEmbed: true,
  usesShield: false,
  adminPerms: true,
  checkArgs: false,
  arguments: "",
};

// returns true when the bot is in the world; otherwise fills the embed with an error
function ready(bot, options, embed) {
  if (bot && bot.entity) return true;
  options.errorEmbed(embed, "The bot is not in the world yet.");
  return false;
}

// keeps held toggle keys (sprint / sneak) in one place
const toggled = { sprint: false, sneak: false };

function toggleKey(name) {
  return {
    ...base,
    name,
    description: `Toggle ${name} on or off`,
    arguments: "[on|off]",
    execute(bot, database, args, options, embed) {
      if (!ready(bot, options, embed)) return;
      const a = args.trim().toLowerCase();
      toggled[name] = a === "on" ? true : a === "off" ? false : !toggled[name];
      bot.setControlState(name, toggled[name]);
      options.successEmbed(embed, `${name} is now ${toggled[name] ? "ON" : "OFF"}`);
    },
  };
}

module.exports = [
  {
    ...base,
    name: "move",
    description: "Hold keys: W A S D, space, shift, ctrl (e.g. w+ctrl 5)",
    checkArgs: true,
    arguments: "<keys> [seconds|hold]",
    execute(bot, database, args, options, embed) {
      if (!ready(bot, options, embed)) return;
      const parts = args.trim().split(/\s+/);
      const keys = parts[0].toLowerCase().split(/[+,]/).map((k) => KEYS[k]);
      if (!keys.length || keys.includes(undefined)) {
        return options.errorEmbed(
          embed,
          "Unknown key. Use: forward/w, back/s, left/a, right/d, jump/space, sprint/ctrl, sneak/shift. Combine with +"
        );
      }
      let ms = 1000;
      let label = "1s";
      if (parts[1] === "hold" || parts[1] === "0") {
        ms = 0;
        label = "until " + options.prefix + "stop";
      } else if (parts[1] !== undefined) {
        const sec = parseFloat(parts[1]);
        if (isNaN(sec) || sec <= 0 || sec > 120) {
          return options.errorEmbed(embed, "Seconds must be between 0.1 and 120, or `hold`.");
        }
        ms = sec * 1000;
        label = sec + "s";
      }
      control.pressKeys(bot, [...new Set(keys)], ms);
      options.successEmbed(embed, `Holding ${parts[0].toUpperCase()} for ${label}`);
    },
  },
  {
    ...base,
    name: "stop",
    description: "Release every key and stop digging / using an item",
    execute(bot, database, args, options, embed) {
      if (!ready(bot, options, embed)) return;
      bot.clearControlStates();
      toggled.sprint = false;
      toggled.sneak = false;
      try {
        bot.stopDigging();
        bot.deactivateItem();
      } catch (e) {}
      options.successEmbed(embed, "All keys released");
    },
  },
  {
    ...base,
    name: "jump",
    description: "Press the jump key once",
    execute(bot, database, args, options, embed) {
      if (!ready(bot, options, embed)) return;
      control.pressKeys(bot, ["jump"], 350);
      options.successEmbed(embed, "Jumped");
    },
  },
  toggleKey("sprint"),
  toggleKey("sneak"),
  {
    ...base,
    name: "look",
    description: "Set the view: <yaw> <pitch> in degrees, or north/south/east/west/up/down",
    checkArgs: true,
    arguments: "<yaw> <pitch> | <direction>",
    async execute(bot, database, args, options, embed, message) {
      if (!ready(bot, options, embed)) return message.channel.send(embed);
      const a = args.trim().toLowerCase().split(/\s+/);
      const named = { south: [0, 0], west: [90, 0], north: [180, 0], east: [-90, 0] };
      let yaw = control.mcYaw(bot);
      let pitch = control.mcPitch(bot);
      if (named[a[0]]) {
        yaw = named[a[0]][0];
        pitch = named[a[0]][1];
      } else if (a[0] === "up") pitch = -90;
      else if (a[0] === "down") pitch = 90;
      else {
        const y = parseFloat(a[0]);
        const p = a[1] === undefined ? pitch : parseFloat(a[1]);
        if (isNaN(y) || isNaN(p)) {
          options.errorEmbed(embed, "Use `look <yaw> <pitch>` or a direction word.");
          return message.channel.send(embed);
        }
        yaw = y;
        pitch = p;
      }
      await control.lookMc(bot, yaw, pitch);
      options.successEmbed(
        embed,
        `Looking ${control.compass(control.mcYaw(bot))} (yaw ${control.mcYaw(bot).toFixed(0)}, pitch ${control.mcPitch(bot).toFixed(0)})`
      );
      message.channel.send(embed);
    },
    sendEmbed: false,
  },
  {
    ...base,
    name: "turn",
    description: "Move the mouse: turn left/right/up/down by degrees (default 90)",
    checkArgs: true,
    arguments: "<left|right|up|down> [degrees]",
    sendEmbed: false,
    async execute(bot, database, args, options, embed, message) {
      if (!ready(bot, options, embed)) return message.channel.send(embed);
      const [dir, degStr] = args.trim().toLowerCase().split(/\s+/);
      const deg = degStr === undefined ? 90 : parseFloat(degStr);
      if (!["left", "right", "up", "down"].includes(dir) || isNaN(deg)) {
        options.errorEmbed(embed, "Use `turn <left|right|up|down> [degrees]`.");
        return message.channel.send(embed);
      }
      let yaw = control.mcYaw(bot);
      let pitch = control.mcPitch(bot);
      if (dir === "right") yaw += deg;
      if (dir === "left") yaw -= deg;
      if (dir === "up") pitch -= deg;
      if (dir === "down") pitch += deg;
      await control.lookMc(bot, yaw, pitch);
      options.successEmbed(
        embed,
        `Now facing ${control.compass(control.mcYaw(bot))} (yaw ${control.mcYaw(bot).toFixed(0)}, pitch ${control.mcPitch(bot).toFixed(0)})`
      );
      message.channel.send(embed);
    },
  },
  {
    ...base,
    name: "lookat",
    description: "Look at the world position x y z",
    checkArgs: true,
    arguments: "<x> <y> <z>",
    execute(bot, database, args, options, embed) {
      if (!ready(bot, options, embed)) return;
      const n = args.trim().split(/\s+/).map(parseFloat);
      if (n.length !== 3 || n.some(isNaN)) {
        return options.errorEmbed(embed, "Use `lookat <x> <y> <z>`.");
      }
      bot.lookAt(new Vec3(n[0], n[1], n[2]), true);
      options.successEmbed(embed, `Looking at ${n.join(" ")}`);
    },
  },
  {
    ...base,
    name: "mouse",
    description: "Click: left = hit / break block, right = use / open (shows any GUI)",
    checkArgs: true,
    arguments: "<left|right> [times]",
    sendEmbed: false,
    async execute(bot, database, args, options, embed, message) {
      if (!ready(bot, options, embed)) return message.channel.send(embed);
      const [btn, countStr] = args.trim().toLowerCase().split(/\s+/);
      if (btn !== "left" && btn !== "right") {
        options.errorEmbed(embed, "Use `mouse left` or `mouse right`.");
        return message.channel.send(embed);
      }
      const times = Math.max(1, Math.min(parseInt(countStr) || 1, 20));
      const pending = btn === "right" ? control.waitWindow(bot, 1500) : null;
      const results = [];
      for (let i = 0; i < times; i++) {
        results.push(btn === "left" ? await control.mouseLeft(bot) : await control.mouseRight(bot));
        if (i < times - 1) await control.wait(250);
      }
      options.successEmbed(embed, results.join("\n"));
      await message.channel.send(embed);
      const opened = pending ? await pending : null;
      if (opened) await control.sendWindow(message.channel, opened, "GUI opened");
    },
  },
  {
    ...base,
    name: "hotbar",
    description: "Press a number key (1-9) to select a hotbar slot",
    checkArgs: true,
    arguments: "<1-9>",
    execute(bot, database, args, options, embed) {
      if (!ready(bot, options, embed)) return;
      const n = parseInt(args.trim());
      if (isNaN(n) || n < 1 || n > 9) return options.errorEmbed(embed, "Use a number from 1 to 9.");
      bot.setQuickBarSlot(n - 1);
      const item = bot.inventory.slots[35 + n];
      options.successEmbed(embed, `Hotbar ${n}: ${item ? control.itemLabel(item) : "empty"}`);
    },
  },
  {
    ...base,
    name: "drop",
    description: "Press Q: drop one of the held item (or the whole stack with `all`)",
    arguments: "[all]",
    sendEmbed: false,
    async execute(bot, database, args, options, embed, message) {
      if (!ready(bot, options, embed)) return message.channel.send(embed);
      const item = bot.heldItem;
      if (!item) {
        options.errorEmbed(embed, "The bot is not holding anything.");
        return message.channel.send(embed);
      }
      const count = args.trim().toLowerCase() === "all" ? item.count : 1;
      const label = control.itemLabel(item);
      const err = await new Promise((resolve) => {
        const t = setTimeout(() => resolve(null), 3000);
        bot.toss(item.type, item.metadata, count, (e) => {
          clearTimeout(t);
          resolve(e || null);
        });
      });
      if (err) options.errorEmbed(embed, "Drop failed: " + err.message);
      else options.successEmbed(embed, `Dropped ${count}x ${label}`);
      message.channel.send(embed);
    },
  },
  {
    ...base,
    name: "say",
    description: "Make the bot type in chat (or run a /command)",
    checkArgs: true,
    arguments: "<text>",
    execute(bot, database, args, options, embed) {
      bot.chat(args);
      options.successEmbed(embed, "Sent");
    },
  },
];

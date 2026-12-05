// Read and click GUIs (chests, menus, the server selector...) from Discord.
const control = require("../utils/control");

const base = {
  type: "discord",
  category: "control",
  usesChat: false,
  sendEmbed: false, // these send their own embeds when the GUI data is ready
  usesShield: false,
  adminPerms: true,
  checkArgs: false,
  arguments: "",
};

module.exports = [
  {
    ...base,
    name: "gui",
    description: "Show the open GUI. `gui auto on|off` posts every GUI that opens",
    arguments: "[auto on|off]",
    async execute(bot, database, args, options, embed, message) {
      const a = args.trim().toLowerCase().split(/\s+/);
      if (a[0] === "auto") {
        if (a[1] === "on") {
          control.setAuto(message.channel.id);
          options.successEmbed(embed, "Every GUI that opens will be posted in this channel");
        } else if (a[1] === "off") {
          control.setAuto(null);
          options.successEmbed(embed, "Auto GUI posting is off");
        } else options.errorEmbed(embed, "Use `gui auto on` or `gui auto off`.");
        return message.channel.send(embed);
      }
      if (!bot.currentWindow) {
        options.errorEmbed(
          embed,
          `No GUI is open. Open one with ${options.prefix}mouse right (or a command that opens a menu).`
        );
        return message.channel.send(embed);
      }
      await control.sendWindow(message.channel, bot.currentWindow, "GUI");
    },
  },
  {
    ...base,
    name: "click",
    description: "Click a slot in the open GUI (or inventory): left, right, shift, middle, drop",
    checkArgs: true,
    arguments: "<slot> [left|right|shift|middle|drop|ctrldrop]",
    async execute(bot, database, args, options, embed, message) {
      const [slotStr, modeStr] = args.trim().toLowerCase().split(/\s+/);
      const mode = modeStr || "left";
      const window = bot.currentWindow || bot.inventory;
      const slot = parseInt(slotStr);
      if (isNaN(slot) || slot < 0 || slot >= window.slots.length) {
        options.errorEmbed(embed, `Slot must be 0-${window.slots.length - 1}.`);
        return message.channel.send(embed);
      }
      const label = window.slots[slot] ? control.itemLabel(window.slots[slot]) : "empty slot";
      const pending = control.waitWindow(bot, 1500); // a click can open another menu
      let note = "";
      try {
        if (mode === "left" || mode === "right") {
          await Promise.race([
            new Promise((resolve, reject) =>
              bot.clickWindow(slot, mode === "left" ? 0 : 1, 0, (err) => (err ? reject(err) : resolve()))
            ),
            control.wait(3000),
          ]);
        } else control.rawClick(bot, window, slot, mode);
      } catch (e) {
        if (/Unknown click type/.test(e.message)) {
          options.errorEmbed(embed, "Click type must be left, right, shift, middle, drop or ctrldrop.");
          return message.channel.send(embed);
        }
        note = `\n(${e.message})`;
      }
      options.successEmbed(embed, `${mode} click on slot ${slot}: ${label}${note}`);
      await message.channel.send(embed);
      const opened = await pending;
      await control.wait(300);
      const now = opened || bot.currentWindow;
      if (now) await control.sendWindow(message.channel, now, "GUI");
    },
  },
  {
    ...base,
    name: "close",
    description: "Close the open GUI (Escape key)",
    execute(bot, database, args, options, embed, message) {
      if (!bot.currentWindow) options.errorEmbed(embed, "No GUI is open.");
      else {
        bot.closeWindow(bot.currentWindow);
        options.successEmbed(embed, "GUI closed");
      }
      message.channel.send(embed);
    },
  },
  {
    ...base,
    name: "inv",
    description: "List the bot's inventory with slot numbers",
    execute(bot, database, args, options, embed, message) {
      const lines = control.inventoryLines(bot);
      embed
        .setColor("#0099E1")
        .setAuthor("🎒 Inventory")
        .setDescription(lines.length ? "```" + lines.join("\n").slice(0, 1900) + "```" : "Empty");
      message.channel.send(embed);
    },
  },
];

// A reaction "remote control": react to the panel message to press keys / click.
const control = require("../utils/control");

const norm = (e) => e.replace(/\uFE0F/g, "");
const toggled = { sprint: false, sneak: false };

const ACTIONS = {
  "⬆️": async (bot) => (control.pressKeys(bot, ["forward"], 1000), "Forward 1s"),
  "⬇️": async (bot) => (control.pressKeys(bot, ["back"], 1000), "Back 1s"),
  "⬅️": async (bot) => (control.pressKeys(bot, ["left"], 1000), "Strafe left 1s"),
  "➡️": async (bot) => (control.pressKeys(bot, ["right"], 1000), "Strafe right 1s"),
  "🦘": async (bot) => (control.pressKeys(bot, ["jump"], 350), "Jump"),
  "🛑": async (bot) => {
    bot.clearControlStates();
    toggled.sprint = toggled.sneak = false;
    try {
      bot.stopDigging();
      bot.deactivateItem();
    } catch (e) {}
    return "Stopped";
  },
  "◀️": async (bot) => (await control.lookMc(bot, control.mcYaw(bot) - 45, control.mcPitch(bot)), "Turned left 45°"),
  "▶️": async (bot) => (await control.lookMc(bot, control.mcYaw(bot) + 45, control.mcPitch(bot)), "Turned right 45°"),
  "🔼": async (bot) => (await control.lookMc(bot, control.mcYaw(bot), control.mcPitch(bot) - 15), "Looked up 15°"),
  "🔽": async (bot) => (await control.lookMc(bot, control.mcYaw(bot), control.mcPitch(bot) + 15), "Looked down 15°"),
  "👊": (bot) => control.mouseLeft(bot),
  "🖱️": (bot) => control.mouseRight(bot),
  "🧍": async (bot) => {
    toggled.sneak = !toggled.sneak;
    bot.setControlState("sneak", toggled.sneak);
    return "Sneak " + (toggled.sneak ? "ON" : "OFF");
  },
  "🏃": async (bot) => {
    toggled.sprint = !toggled.sprint;
    bot.setControlState("sprint", toggled.sprint);
    return "Sprint " + (toggled.sprint ? "ON" : "OFF");
  },
  "🗑️": async (bot) => {
    const item = bot.heldItem;
    if (!item) return "Nothing to drop";
    bot.toss(item.type, item.metadata, 1, () => {});
    return "Dropped 1x " + control.itemLabel(item);
  },
  "📦": async (bot) => (bot.currentWindow ? "GUI: " + control.windowTitle(bot.currentWindow) + " (posted below)" : "No GUI open"),
  "❌": async (bot) => {
    if (!bot.currentWindow) return "No GUI open";
    bot.closeWindow(bot.currentWindow);
    return "GUI closed";
  },
  "🔄": async () => "Refreshed",
};
const LOOKUP = {};
Object.keys(ACTIONS).forEach((k) => (LOOKUP[norm(k)] = k));

module.exports = {
  name: "control",
  description: "Open a reaction remote: arrows, jump, turn, click, drop, GUI",
  checkArgs: false,
  arguments: "",
  type: "discord",
  category: "control",
  usesChat: false,
  sendEmbed: false,
  usesShield: false,
  adminPerms: true,
  async execute(bot, database, args, options, embed, message) {
    if (!bot.entity) {
      options.errorEmbed(embed, "The bot is not in the world yet.");
      return message.channel.send(embed);
    }
    const render = (last) =>
      embed
        .setColor("#0099E1")
        .setAuthor("🕹️ Bot Remote")
        .setDescription(
          "```" + control.statusText(bot) + "```\n" +
            "⬆️⬇️⬅️➡️ move  🦘 jump  🛑 stop  ◀️▶️ turn  🔼🔽 look\n" +
            "👊 left click  🖱️ right click  🧍 sneak  🏃 sprint  🗑️ drop  📦 GUI  ❌ close  🔄 refresh\n" +
            (last ? "\n**Last:** " + last : "")
        );
    render();
    const panel = await message.channel.send(embed);
    for (const emoji of Object.keys(ACTIONS)) {
      try {
        await panel.react(emoji);
      } catch (e) {}
    }
    const collector = panel.createReactionCollector(
      (reaction, user) => !user.bot && LOOKUP[norm(reaction.emoji.name)] !== undefined,
      { time: 15 * 60 * 1000 }
    );
    collector.on("collect", async (reaction, user) => {
      try {
        const member = await message.guild.members.fetch(user.id);
        if (!member.hasPermission("ADMINISTRATOR")) return;
        const key = LOOKUP[norm(reaction.emoji.name)];
        let result;
        try {
          result = await ACTIONS[key](bot);
        } catch (e) {
          result = "Failed: " + e.message;
        }
        if (norm(key) === "📦" && bot.currentWindow) await control.sendWindow(message.channel, bot.currentWindow, "GUI");
        await control.wait(150);
        render(result);
        await panel.edit(embed);
      } catch (e) {
        console.log(e.message);
      } finally {
        reaction.users.remove(user).catch(() => {}); // needs Manage Messages, otherwise ignored
      }
    });
    collector.on("end", () => panel.reactions.removeAll().catch(() => {}));
  },
};

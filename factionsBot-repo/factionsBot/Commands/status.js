const control = require("../utils/control");

module.exports = [
  {
    name: "status",
    description: "Bot position, facing, health, held item and what it is looking at",
    checkArgs: false,
    arguments: "",
    type: "discord",
    category: "control",
    usesChat: false,
    sendEmbed: true,
    usesShield: false,
    adminPerms: true,
    execute(bot, database, args, options, embed) {
      if (!bot.entity) return options.errorEmbed(embed, "The bot is not in the world yet.");
      embed
        .setColor("#0099E1")
        .setAuthor("📍 Bot Status")
        .setDescription("```" + control.statusText(bot) + "```");
    },
  },
  {
    name: "players",
    description: "List the players currently online",
    checkArgs: false,
    arguments: "",
    type: "discord",
    category: "factions",
    usesChat: false,
    sendEmbed: true,
    usesShield: false,
    adminPerms: false,
    execute(bot, database, args, options, embed) {
      const names = Object.keys(bot.players || {}).sort((a, b) => a.localeCompare(b));
      let list = names.join(", ");
      if (list.length > 1800) list = list.slice(0, 1797) + "...";
      embed
        .setColor("#0099E1")
        .setAuthor("👥 Online Players")
        .setTitle("Total: " + names.length)
        .setDescription(list ? "```" + list + "```" : "No players");
    },
  },
];

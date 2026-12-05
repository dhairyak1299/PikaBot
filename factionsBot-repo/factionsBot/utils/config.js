const config = require("./loadConfig");

const options = {
  host: config.serverip, // optional
  port: 25565, // optional
  username: config.username,
  auth: "offline", // cracked account: no Mojang/Microsoft auth
  serverPassword: config.password, // sent in chat as /login <password> after joining
  joinCommand: "/server opfactions", // only used if the menu item is not found
  debug: true, // prints packet counts every 2s (set false once the issue is solved)
  joinGui: {
    openItem: "compass", // hotbar item right-clicked to open the server menu
    target: "opfactions", // menu item to click (case/spaces/colors ignored)
    hubMessage: "server selector", // chat text that means the bot is back in the hub
    retrySeconds: 30, // minimum gap between menu attempts
  },
  version: "1.8.8", // false corresponds to auto version detection (that's the default), put for example "1.8.8" if you need a specific version
  serverIP: config.serverip,
  botToken: config.botToken,
  prefix: config.prefix,
  minuteToMS: 60 * 1000,
  urls: {
    uuid: "https://crafatar.com/avatars/",
    tnt: "https://i.imgur.com/oAJOKSy.jpg",
    mojang: "https://authserver.mojang.com/authenticate",
    serverStatus: "https://api.mcsrvstat.us/2/",
  },
  channelCommands: [
    "weewoo",
    "wallchecks",
    "bufferchecks",
    "serverchat",
    "ftop",
    "flist",
    "verify",
    "bank",
  ],
  commands: ["joinCommand"],
  timeCommands: [
    "auto_ftop",
    "auto_flist",
    "auto_wallcheck",
    "auto_buffercheck",
    "auto_joincommand",
    "ping_walls_unchecked_after",
    "ping_buffers_unchecked_after",
    "latency",
  ],
  wait: (time) => new Promise((resolve) => setTimeout(resolve, time)),
  uuidOf(bot, name) {
    const p = bot.players && bot.players[name];
    if (p && p.uuid) return p.uuid;
    return bot.player && bot.player.uuid ? bot.player.uuid : "";
  },
  getDifference(previousTime, currentTime) {
    var d = Math.abs(currentTime - previousTime) / 1000;
    var r = {};
    Object.keys(timeFormat).forEach(function (key) {
      r[key] = Math.floor(d / timeFormat[key]);
      d -= r[key] * timeFormat[key];
    });
    return r;
  },
  boldWrap(str) {
    return "**".concat(str).concat("**");
  },
  singleWrap(str) {
    return "`".concat(str).concat("`");
  },
  tripleWrap(str) {
    return "```".concat(str).concat("```");
  },
  underlineWrap(str) {
    return "__".concat(str).concat("__");
  },
  italicsWrap(str) {
    return "_".concat(str).concat("_");
  },
  spoilerWrap(str) {
    return "||".concat(str).concat("||");
  },
  redWrap(str) {
    return "```diff\n".concat(str).concat("\n```");
  },
  orangeWrap(str) {
    return "```fix\n".concat(str).concat("\n```");
  },
  greenWrap(str) {
    return "```yaml\n".concat(str).concat("\n```");
  },
  lightGreenWrap(str) {
    return "```css\n".concat(str).concat("\n```");
  },
  successEmbed(embed, description) {
    embed
      .setColor("#00d166")
      .setAuthor("✅ Success")
      .setDescription(this.boldWrap(description));
  },
  errorEmbed(embed, description) {
    embed
      .setColor("#f8c300")
      .setAuthor("⚠️ Error")
      .setDescription(this.boldWrap(description));
  },
  cooldownEmbed(embed, description) {
    embed
      .setColor("#CC7900")
      .setAuthor("⏳ Cooldown")
      .setDescription(this.boldWrap(description));
  },
  permissionEmbed(embed, description) {
    embed
      .setColor("#A62019")
      .setAuthor("🚫 Permission")
      .setDescription(this.boldWrap(description));
  },
};

const timeFormat = {
  months: 2592000,
  weeks: 604800,
  days: 86400,
  hours: 3600,
  minutes: 60,
  seconds: 1,
};

module.exports = {
  options,
};

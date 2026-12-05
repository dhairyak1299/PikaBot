// Settings come from environment variables first (GitHub Codespaces secrets,
// Docker, etc.) and fall back to config.json for local use.
const fs = require("fs");
const path = require("path");

let file = {};
try {
  file = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "config.json"), "utf8"));
} catch (e) {}

const env = process.env;
module.exports = {
  username: env.MC_USERNAME || file.username,
  password: env.MC_PASSWORD !== undefined ? env.MC_PASSWORD : file.password,
  serverip: env.MC_SERVER || file.serverip,
  botToken: env.DISCORD_TOKEN || file.botToken,
  prefix: env.BOT_PREFIX || file.prefix || "!",
};

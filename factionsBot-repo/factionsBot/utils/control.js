// Helpers used by the control / GUI commands (mouse, keyboard, windows).
const Vec3 = require("vec3");
const discord = require("discord.js");
const { options } = require("./config");

const EYE_HEIGHT = 1.62;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const strip = (s) => String(s == null ? "" : s).replace(/\u00a7./g, "");

// ---------------------------------------------------------------- text helpers

function chatText(raw) {
  if (raw == null) return "";
  let obj = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch (e) {
      return strip(raw);
    }
  }
  const walk = (o) => {
    if (o == null) return "";
    if (typeof o === "string") return o;
    let out = o.text || "";
    if (!out && o.translate) out = o.translate;
    if (Array.isArray(o.extra)) out += o.extra.map(walk).join("");
    return out;
  };
  return strip(Array.isArray(obj) ? obj.map(walk).join("") : walk(obj));
}

function itemLabel(item) {
  if (!item) return "";
  let name = item.displayName || item.name || "unknown";
  try {
    const custom = item.nbt.value.display.value.Name.value;
    if (custom) name = custom;
  } catch (e) {}
  return strip(name);
}

function itemLore(item) {
  try {
    return item.nbt.value.display.value.Lore.value.value.map(strip);
  } catch (e) {
    return [];
  }
}

function describeSlot(slot, item) {
  let line = `${slot}: ${itemLabel(item)}`;
  if (item.count > 1) line += ` x${item.count}`;
  const lore = itemLore(item).filter((l) => l.trim().length);
  if (lore.length) {
    let extra = lore.slice(0, 3).join(" | ");
    if (extra.length > 110) extra = extra.slice(0, 107) + "...";
    line += ` - ${extra}`;
  }
  return line;
}

function windowTitle(window) {
  return (window && chatText(window.title)) || "Window";
}

function containerEnd(window) {
  return window.inventoryStart != null ? window.inventoryStart : window.slots.length;
}

// Splits the container part of a window into pages that fit in an embed.
function windowPages(window, limit = 1800) {
  const end = containerEnd(window);
  const lines = [];
  for (let s = 0; s < end; s++) {
    if (window.slots[s]) lines.push(describeSlot(s, window.slots[s]));
  }
  if (!lines.length) return ["(this window has no items)"];
  const pages = [];
  let current = "";
  for (const line of lines) {
    if ((current + line + "\n").length > limit) {
      pages.push(current);
      current = "";
    }
    current += line + "\n";
  }
  if (current) pages.push(current);
  return pages;
}

async function sendWindow(channel, window, heading = "GUI") {
  const pages = windowPages(window);
  const end = containerEnd(window);
  const shown = Math.min(pages.length, 4);
  for (let i = 0; i < shown; i++) {
    const embed = new discord.MessageEmbed()
      .setColor("#0099E1")
      .setDescription("```" + pages[i] + "```");
    if (i === 0) {
      embed
        .setAuthor(`🖥️ ${heading}: ${windowTitle(window)}`)
        .setFooter(`Slots 0-${end - 1} • ${options.prefix}click <slot> [left|right|shift|middle|drop]`);
    }
    if (i === shown - 1 && pages.length > shown) {
      embed.setFooter("More items not shown (list too long)");
    }
    await channel.send(embed);
  }
}

function inventoryLines(bot) {
  const lines = [];
  const slots = bot.inventory.slots;
  for (let s = 5; s <= 44; s++) {
    if (!slots[s]) continue;
    let tag = "";
    if (s >= 5 && s <= 8) tag = " [armor]";
    else if (s >= 36) tag = ` [hotbar ${s - 35}]`;
    lines.push(describeSlot(s, slots[s]) + tag);
  }
  return lines;
}

// ----------------------------------------------------------- auto GUI posting

const state = { autoChannel: null };

function setAuto(channelId) {
  state.autoChannel = channelId;
}

function onWindowOpen(client, window) {
  if (!state.autoChannel) return;
  const channel = client.channels.cache.get(state.autoChannel);
  if (channel) sendWindow(channel, window, "GUI opened").catch(() => {});
}

function waitWindow(bot, ms) {
  return new Promise((resolve) => {
    const onOpen = (window) => {
      clearTimeout(timer);
      resolve(window);
    };
    const timer = setTimeout(() => {
      bot.removeListener("windowOpen", onOpen);
      resolve(null);
    }, ms);
    bot.once("windowOpen", onOpen);
  });
}

// --------------------------------------------------------------- view / angles
// Angles follow the F3 screen: yaw 0 = south, 90 = west, 180 = north, -90 = east;
// pitch -90 = straight up, +90 = straight down.

function mcYaw(bot) {
  let y = 180 - (bot.entity.yaw * 180) / Math.PI;
  while (y > 180) y -= 360;
  while (y <= -180) y += 360;
  return y;
}

function mcPitch(bot) {
  return (-bot.entity.pitch * 180) / Math.PI;
}

async function lookMc(bot, yaw, pitch) {
  pitch = Math.max(-90, Math.min(90, pitch));
  bot.look(((180 - yaw) * Math.PI) / 180, (-pitch * Math.PI) / 180, true);
  await wait(80);
}

function compass(yaw) {
  const names = ["south", "south-west", "west", "north-west", "north", "north-east", "east", "south-east"];
  return names[Math.round((((yaw % 360) + 360) % 360) / 45) % 8];
}

function lookVec(bot) {
  const y = bot.entity.yaw;
  const p = bot.entity.pitch;
  return new Vec3(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}

function eye(bot) {
  return bot.entity.position.offset(0, EYE_HEIGHT, 0);
}

function rayBlock(bot, max = 5) {
  const origin = eye(bot);
  const dir = lookVec(bot);
  for (let t = 0.1; t <= max; t += 0.1) {
    const block = bot.blockAt(origin.plus(dir.scaled(t)));
    if (block && block.boundingBox !== "empty") return block;
  }
  return null;
}

function rayEntity(bot, max = 3.5) {
  const origin = eye(bot);
  const dir = lookVec(bot);
  let best = null;
  let bestDist = Infinity;
  for (const id of Object.keys(bot.entities)) {
    const e = bot.entities[id];
    if (!e || e === bot.entity || !e.position) continue;
    const toCenter = e.position.offset(0, (e.height || 1.8) / 2, 0).minus(origin);
    const dist = toCenter.norm();
    if (dist > max || dist < 0.01) continue;
    if (toCenter.dot(dir) / dist < 0.93) continue; // roughly inside the crosshair
    if (dist < bestDist) {
      best = e;
      bestDist = dist;
    }
  }
  return best;
}

function entityName(e) {
  return e.username || e.displayName || e.name || e.type || "entity";
}

// ----------------------------------------------------------- keyboard / mouse

function pressKeys(bot, keys, ms) {
  keys.forEach((k) => bot.setControlState(k, true));
  if (ms > 0) setTimeout(() => keys.forEach((k) => bot.setControlState(k, false)), ms);
}

async function mouseLeft(bot) {
  const ent = rayEntity(bot);
  if (ent) {
    bot.attack(ent);
    return "Attacked " + entityName(ent);
  }
  const block = rayBlock(bot);
  if (block) {
    try {
      await new Promise((resolve, reject) =>
        bot.dig(block, (err) => (err ? reject(err) : resolve()))
      );
      return "Broke " + block.name;
    } catch (e) {
      return `Could not break ${block.name} (${e.message})`;
    }
  }
  bot.swingArm();
  return "Swung arm (nothing in reach)";
}

async function mouseRight(bot) {
  const ent = rayEntity(bot);
  if (ent) {
    bot.activateEntity(ent);
    return "Right-clicked " + entityName(ent);
  }
  const block = rayBlock(bot);
  if (block) {
    bot.activateBlock(block);
    return "Right-clicked " + block.name;
  }
  bot.activateItem();
  return "Used held item";
}

// mineflayer's clickWindow only does plain left/right clicks, so the other
// click types are sent as raw window_click packets.
const RAW_CLICKS = { shift: [0, 1], middle: [2, 3], drop: [0, 4], ctrldrop: [1, 4] };
let rawAction = 20000;

function rawClick(bot, window, slot, kind) {
  const spec = RAW_CLICKS[kind];
  if (!spec) throw new Error("Unknown click type: " + kind);
  const it = window.slots[slot];
  const item = it
    ? { blockId: it.type, itemCount: it.count, itemDamage: it.metadata, nbtData: it.nbt }
    : { blockId: -1 };
  bot._client.write("window_click", {
    windowId: window.id,
    slot,
    mouseButton: spec[0],
    action: rawAction++,
    mode: spec[1],
    item,
  });
}

function statusText(bot) {
  const p = bot.entity.position;
  const held = bot.heldItem ? `${itemLabel(bot.heldItem)} x${bot.heldItem.count}` : "nothing";
  const ent = rayEntity(bot);
  const block = ent ? null : rayBlock(bot);
  const target = ent ? entityName(ent) : block ? block.name : "nothing";
  const yaw = mcYaw(bot);
  return [
    `Position: ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`,
    `Facing: ${compass(yaw)} (yaw ${yaw.toFixed(0)}, pitch ${mcPitch(bot).toFixed(0)})`,
    `Health: ${bot.health}   Food: ${bot.food}`,
    `Holding: ${held}`,
    `Looking at: ${target}`,
    `GUI open: ${bot.currentWindow ? windowTitle(bot.currentWindow) : "no"}`,
  ].join("\n");
}

module.exports = {
  wait,
  strip,
  chatText,
  itemLabel,
  itemLore,
  describeSlot,
  windowTitle,
  windowPages,
  sendWindow,
  inventoryLines,
  setAuto,
  onWindowOpen,
  waitWindow,
  mcYaw,
  mcPitch,
  lookMc,
  compass,
  rayBlock,
  rayEntity,
  entityName,
  pressKeys,
  mouseLeft,
  mouseRight,
  rawClick,
  statusText,
};

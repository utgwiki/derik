const fs = require("fs");
const path = require("path");
const { PermissionFlagsBits } = require("discord.js");
const { EVENT_TRACKER } = require("../config.js");

const statePath = path.join(__dirname, "..", "tracker", "serverevents.json");
let settings = {};

function load() {
    if (!fs.existsSync(statePath)) {
        fs.mkdirSync(path.dirname(statePath), { recursive: true });
        fs.writeFileSync(statePath, "{}\n");
    }
    try {
        settings = JSON.parse(fs.readFileSync(statePath, "utf8"));
    } catch (error) {
        console.warn("Could not read server event settings, starting fresh:", error.message);
        settings = {};
    }
}

function save() {
    fs.writeFileSync(statePath, `${JSON.stringify(settings, null, 2)}\n`);
}

load();

// Servers with no saved choice follow EVENT_TRACKER.createDiscordEvents.
function isServerEventsEnabled(guildId) {
    if (!guildId) return false;
    const value = settings[String(guildId)];
    if (typeof value === "boolean") return value;
    return EVENT_TRACKER?.createDiscordEvents === true;
}

function setServerEventsEnabled(guildId, enabled) {
    settings[String(guildId)] = Boolean(enabled);
    save();
}

async function canManageServerEvents(guild) {
    if (!guild) return false;
    let member = guild.members.me;
    if (!member) {
        try {
            member = await guild.members.fetchMe();
        } catch {
            return false;
        }
    }
    return Boolean(member?.permissions?.has?.(
        PermissionFlagsBits.CreateEvents | PermissionFlagsBits.ManageEvents
    ));
}

module.exports = {
    isServerEventsEnabled,
    setServerEventsEnabled,
    canManageServerEvents
};

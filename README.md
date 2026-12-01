<p align="center">
  <img src="https://files.catbox.moe/e37ipu.png" width="400" alt="banner">
</p>

<h3 align="center">the all-in-one wiki bot</h3>

<p align="center">
  <a href="https://discord.com/oauth2/authorize?client_id=1487822524808040669">Add to server</a>
</p>

## Setup

### Requirements

- Node.js 17.3 or newer
- A Discord application and bot token from the [Discord Developer Portal](https://discord.com/developers/applications)

### Installation

1. Clone the repository and enter its directory:

   ```bash
   git clone https://github.com/utgwiki/derik.git
   cd derik
   ```

2. Install the dependencies:

   ```bash
   npm install
   ```

3. Create your environment file from the example:

   ```bash
   cp .env.example .env
   ```

4. Open `.env` and replace `your_discord_token_here` with the bot token from the Discord Developer Portal. If `WEB_SERVER` is enabled, the web server uses port `3000` by default; set `PORT` to a different value if needed.

5. Start the bot:

   ```bash
   npm start
   ```

### Bot permissions for forking/self-hosting

When inviting your own fork, grant these server permissions (the ones the hosted Derik uses):

| Permission | Why it's needed |
| --- | --- |
| **Create Events** | Mirrors Roblox events as Discord scheduled events when `EVENT_TRACKER.createDiscordEvents` is enabled. |
| **Embed Links** | Posts wiki page embeds and other link previews. |
| **Manage Events** | Edits or cancels the scheduled events the bot created when Roblox event details change. |
| **Manage Messages** | Deletes its own replies when the original author reacts with 🗑️. |
| **Read Message History** | Fetches its previous reply so embeds can be updated when the source message is edited. |
| **Send Messages** | Posts wiki embeds and tracker announcements. |
| **Send Messages in Threads** | Lets those same replies work inside threads. |

Invite with the `bot` and `applications.commands` scopes, and enable the **Message Content Intent** in the Discord Developer Portal so `[[Page]]` / `{{Template}}` message triggers work. The `/config serverevents` command is restricted to members with the **Administrator** permission.

### Server event setting

Use `/config serverevents enabled:true` or `enabled:false` (Administrators only) to opt this server in or out. The choice is stored per server in `tracker/serverevents.json`; servers without a saved choice follow `EVENT_TRACKER.createDiscordEvents`. When enabled, tracked Roblox events are mirrored into **every** server where the bot has the Create Events / Manage Events permission, not just the server containing the announcement channel. If an Administrator enables it but the bot lacks that permission, the command replies with an ephemeral warning and events start being created once the permission is granted.

## Configuration

Most bot behavior is configured in [`config.js`](config.js). Restart the bot after making changes.

| Setting | Description |
| --- | --- |
| `BOT_NAME` | Optional display name. If empty or omitted, the bot’s Discord name is used. |
| `WIKIS` | Defines the supported wikis. Each entry contains the wiki name, MediaWiki API endpoint, article URL, message prefix, optional emoji, and optionally `default: true`. |
| `WIKI_MAP` | Optional map of Discord channel or category IDs to wiki keys. Without a channel/category match, the wiki marked `default: true` is used. If none is marked, the first wiki is used. |
| `COMMANDS` | Enables or disables slash commands. Set a command to `false` to prevent registration. Available commands are `speedrun`, `contribs`, `wiki`, `parse`, `user`, and `random`. |
| `INLINE_TEXT` | Enables parsing inline wiki syntax such as `[[Page]]` and `{{Template}}`. Set it to `false` to disable those message triggers while keeping slash commands available. |
| `EMOJIS` | Optional feature emojis: `speedrun` is used on speedrun buttons and `contribs` is used in contribution score leaderboards. Leave either value empty or unset to omit that emoji. |
| `WEB_SERVER` | Starts the small status web server when `true`. Set it to `false` to disable the server; `PORT` is then not required. |
| `STATUS_OPTIONS` | Customizes the bot’s rotating Discord status messages and activity types. |
| `STATUS_INTERVAL_MS` | Controls how often the bot rotates its status. The default is five minutes. |
| `PAGE_CACHE_MS` | Controls how long page lookups stay cached in memory. The default is 30 minutes. |
| `NOT_FOUND_DELETE_MS` | Controls how long "not found" messages stay visible before being deleted. This applies to both single and multiple page links. The default is 5 seconds. |
| `TRACKER` | Configure the Roblox tracker. Set `roleId` to the role that should be pinged, `distribution` to map Discord channel IDs to one or more Roblox universe IDs (not place IDs); an entry may also be an object such as `{ universeId: "123", ping: false }` to suppress role pings for that universe (plain string entries ping as usual). `frequency` is the visit milestone interval. `updatePingAfterMs` controls the quiet period before a single update can ping the role, while `updateBatchWindowMs` controls how updates within five minutes are compiled. `intervalMs` controls how often Roblox is checked and defaults to three minutes. |
| `EVENT_TRACKER` | Configure the Roblox experience-event tracker. It reuses `TRACKER.roleId` and `TRACKER.distribution` unless overridden with its own `roleId`/`distribution`. `visibility` (default `public`) and either `endsBefore` or `lookaheadDays` control which events are fetched; `pastEventGraceDays` controls how recently an event may have ended and still be announced; `createDiscordEvents` is the default for servers that have not used `/config serverevents` (it is `false` in the example config, `true` in the live config) and controls mirroring Roblox events as External Discord scheduled events; `intervalMs` and `maxPages` control polling and pagination; `fetchRetryAttempts` retries Roblox 429/5xx responses with backoff and `requestStaggerMs` spaces out universes in one poll. Set `enabled: false` to turn it off independently of `COMMANDS.tracker`. |

The tracker announces visit milestones, public game updates, newly added subplaces, and subplace updates. Visit milestone and subplace update messages never ping a role. On its first launch with no tracker state, it silently records the current baselines and waits `updatePingAfterMs` before announcing new milestones or updates. Cookie-free update detection compares each place's `updated` timestamp from the public `develop.roblox.com/v2/universes/{universeId}/places` endpoint: root place changes use the regular update message, while each subplace change gets its own message without a ping. Detected bursts of updates are compiled without pinging the role, and last-seen values are stored in [`tracker/visitchecker.json`](tracker/visitchecker.json). Set `COMMANDS.tracker` to `false` to disable all tracker checks and role pings; the tracker will not start at all in that mode.

For private universes, `games.roblox.com/v1/games` hides the title behind `[TITLE UNAVAILABLE]`. The tracker falls back to the root place's real name from `develop.roblox.com/v2/universes/{universeId}/places` — the same cookie-free endpoint used to detect updates — so private games still show their actual name.

The event tracker polls `apis.roblox.com/virtual-events/v2/universes/{universeId}/experience-events` (the public endpoint, no cookie needed) and posts new/changed events as Discord Components V2 messages with a thumbnail. The thumbnail is resolved from the event's `thumbnails.mediaId` through `thumbnails.roblox.com/v1/assets`, which returns a direct image URL for the same asset shown at `create.roblox.com/store/asset/{mediaId}`, then downloaded and attached so it always renders. Events without a custom thumbnail fall back to the experience icon from `thumbnails.roblox.com/v1/games/icons`. The role ping and status line sit in a text display above the container. The first poll of a universe only records a baseline; afterwards, a new event ID is announced as **New event**, a changed `startUtc`/`endUtc` as **Event updated**, and an event whose start time has passed as **Event started** (once per event, and again if it is rescheduled). Event baselines are stored in [`tracker/eventchecker.json`](tracker/eventchecker.json). With `createDiscordEvents: true`, each announced Roblox event is also mirrored as a Discord **External** scheduled event (`GuildOnly` privacy, start/end times, description, and the Roblox event link as its location); date changes edit the existing event, and the mapping is persisted so polls don't create duplicates. Every poll (including the first one) reconciles upcoming events with Discord: a Roblox event that was already announced but has no calendar entry gets one on launch, and existing entries are matched by their Roblox event link if the saved mapping is missing. If the bot lacks the Create Events permission, calendar creation is skipped with a console warning. Set `COMMANDS.tracker` to `false` to disable both trackers.

Messages can also use interwiki links configured by the channel’s wiki, such as `[[wikipedia:Chicken]]` or `[[commons:Main page]]`. The bot reads the source wiki’s MediaWiki interwiki map, verifies that the destination page exists through its API, and then creates the usual extract embed with a link to the destination wiki. Prefixes configured in `config.js` take precedence over interwiki prefixes.

`{{Name}}` expands to the page `Template:Name`, like a template transclusion. `{{:Name}}` embeds the main-namespace page `Name`, and `{{:Help:Name}}` embeds `Help:Name`. `{{Help:Name}}` also embeds `Help:Name`. Likewise, `[[User:Name]]` shows the user’s profile, while `[[User:Name/subpage]]` embeds the user subpage.

When adding a wiki, add its configuration to `WIKIS` and update `WIKI_MAP` or the relevant status messages as needed. Discord channel, category, and emoji IDs can be copied using Discord’s Developer Mode. Emoji values are optional; unset values are omitted from buttons and contribution score lists.

## Web server and Instatus

`bot/server.js` starts a small web server so Instatus can check whether the bot is active. It listens on `0.0.0.0` and uses the `PORT` value from `.env` (or port `3000` when it is unset). Set `WEB_SERVER` to `false` to skip starting it; in that case, `PORT` is not required.

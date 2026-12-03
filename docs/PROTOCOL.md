# How the official app talks to the blasters

This is what we learned by reading version 1.2.8 of the official Laser Ops Pro app for Android (`com.hasbro.nerflaser`). The app is a Unity game, and its logic is ordinary .NET code in `assets/bin/Data/Managed/Assembly-CSharp.dll`, so it can be read with `monodis` from Mono. The class names mentioned below come from that file. Nothing from the app itself (code, images, sounds) belongs in this repo: we only keep the facts needed to talk to the blasters.

Everything here was read from the code and none of it has been tried on a real blaster yet. Where we are guessing, the text says so.

## Bluetooth

Each blaster is a Bluetooth Low Energy device. The app finds blasters by scanning for their service, connects to one, turns on notifications on one characteristic and writes commands to another.

| What | UUID |
|---|---|
| Blaster service | `073e1435-85d1-455c-97cd-0b8262f20eac` |
| Notify (blaster to phone) | `073e1382-85d1-455c-97cd-0b8262f20eac` |
| Write (phone to blaster) | `073e1383-85d1-455c-97cd-0b8262f20eac` |
| "Radio" notify | `073e0756-85d1-455c-97cd-0b8262f20eac` |
| "Radio" write | `073e0757-85d1-455c-9cd-0b8262f20eac` (sic, one digit is missing in the app) |

The two "radio" characteristics are declared in `BlasterProfile` but never used anywhere in the app.

A message is just bytes: the first byte is the command code and the rest are its arguments. There is no length, checksum or encryption on top. Numbers bigger than one byte are sent high byte first (big-endian). The app sends at most one command every 0.1 seconds (`BLEManager.BLE_INTERVAL`) from a queue, and we should do the same.

## Commands from the phone to the blaster

These come from `EApp2ToyCodes` and the methods of `BlasterController` that build them. "u16" means two bytes, high byte first.

| Code | Name | Bytes after the code |
|---|---|---|
| 0x20 | REQUEST_MAC_ID | none |
| 0x33 | REQUEST_TEAM | none |
| 0x34 | REQUEST_BLASTER_TYPE | none |
| 0x35 | REQUEST_BLASTER_ATTRIBUTES | none |
| 0x36 | SET_BLASTER_ATTRIBUTES | sound pack, max ammo, damage, reload time, firing rate, blaster type, max HP, level, name 1, name 2, 0, disabled cooldown (12 bytes) |
| 0x37 | POWER_SHOT_ENABLE | damage, ammo cost, sound |
| 0x38 | REQUEST_HIT_POINTS | none |
| 0x39 | SET_HIT_POINTS | HP |
| 0x3a | REQUEST_AMMO_LEVEL | none |
| 0x3b | SET_AMMO_LEVEL | ammo |
| 0x3c | SET_RESPAWN_TIME | seconds |
| 0x3d | SET_TEAM | team (0 = team 1, 1 = team 2, 2 = free for all) |
| 0x40 | REQUEST_GAME_UPDATE | none |
| 0x41 | START_GAME | delay in milliseconds (u16) |
| 0x42 | END_GAME | none |
| 0x43 | SET_SOUND_PACKAGE | sound pack (0 to 4) |
| 0x44 | SET_PLAYER_ID | player ID |
| 0x46 | SET_BLASTER_TYPE | type |
| 0x47 | REQUEST_GAME_STATUS | none |
| 0x48 | REQUEST_PLAYER_ID | none |
| 0x49 | SET_PLAYER_AND_TEAM | player ID, team |
| 0x4a | GAME_SETUP | see below (11 bytes) |
| 0x4b | REQUEST_FIRMWARE_VER | none |
| 0x4c | SET_DISABLED_COOLDOWN_DURATION | duration, increment, max |
| 0x4d | SET_DAMAGE_MODIFIER | multiplier, subtract |
| 0x4e | PLAY_SOUND | sound index, interrupt (0 or 1) |
| 0x4f | TOGGLE_DEVICE_SOUND | on or off |
| 0x50 | OVERRIDE_LED_COLOR | colour index, seconds |
| 0x51 | REQUEST_BATTERY_LEVEL | none |
| 0x53 | HEALING_MODE_ENABLE | healing, ammo cost, sound |
| 0x54 | REQUEST_STAT_ON_PLAYER | player ID |
| 0x55 | REQUEST_DAMAGE_MODIFIER | none |
| 0x56 | CLEAR_BLASTER_ATTRIBUTE | none |
| 0x57 | SAVE_BLASTER_ATTRIBUTE | none |
| 0x58 | ENGAGE_BASE_STATION | none |
| 0x59 | DISENGAGE_BASE_STATION | none |
| 0x5a | SIMULATE_HIT | shooter ID, shooter team, damage, power shot flag, healing flag (the flags are a guess) |
| 0x5b | SET_VOLUME | volume |
| 0x5c | HEALING_MODE_DISABLE | none |

Blaster types are 0 pistol, 1 rifle, 2 sidearm, 3 sniper, 4 uzi and 63 unknown. Sound packs are 0 (default) to 4.

GAME_SETUP (0x4a) is the command that sets the rules of a match. Its bytes, in order, are the disabled cooldown increment, the disabled cooldown maximum, how many times a player can be knocked out before they are out of the game (the app sends 255 for "no limit" on every blaster except the phone's own one), the game length (u16, seconds as far as we can tell), when health starts draining (u16), how often it drains, how much it drains each time, and the pre-game delay in milliseconds (u16). After GAME_SETUP the app sends START_GAME with the countdown.

## Reports from the blaster to the phone

These come from `EToy2AppCodes` and `BlasterController.DataReceived`.

| Code | Name | Bytes after the code |
|---|---|---|
| 0x20 | REPORT_MAC_ID | the address as 6 text bytes |
| 0x30 | REPORT_HIT | shooter team, shooter ID, damage, HP left |
| 0x31 | REPORT_RELOAD | ammo |
| 0x32 | REPORT_SHOT_FIRED | unknown byte, ammo left |
| 0x33 | REPORT_TEAM | team |
| 0x34 | REPORT_BLASTER_TYPE | type |
| 0x35 | REPORT_BLASTER_ATTRIBUTES | the same 12 bytes as SET_BLASTER_ATTRIBUTES |
| 0x38 | REPORT_HIT_POINTS | HP |
| 0x3a | REPORT_AMMO_LEVEL | ammo |
| 0x3e | REPORT_PLAYER_DISABLED | none used (the app starts a timer of cooldown + 6 seconds) |
| 0x3f | REPORT_PLAYER_RESPAWN | none used (HP and ammo go back to full) |
| 0x40 | REPORT_GAME_UPDATE | times knocked out, ammo, HP |
| 0x47 | REPORT_GAME_STATUS | shots fired (u16) |
| 0x48 | REPORT_PLAYER_ID | player ID |
| 0x49 | REPORT_TRIGGER_PULLED | none used |
| 0x4b | REPORT_FIRMWARE_VER | version |
| 0x4d | REPORT_DAMAGE_MODIFIER | multiplier, subtract |
| 0x51 | REPORT_BATTERY_LEVEL | level (u16) |
| 0x52 | REPORT_RELOAD_START | none used |
| 0x54 | REPORT_STAT_ON_PLAYER | hits on us by that player (u16), times they knocked us out, that player's ID |

A hit from your own team heals instead of hurting, and the blaster works this out by itself and sends the new HP in the last byte of REPORT_HIT.

## Base station mode, the "long play" game

This is how the official app runs a local multiplayer game without the phones staying connected the whole time, and it is what LibreLaser needs most.

1. The phone connects to a blaster and sets it up: team, player ID, attributes and GAME_SETUP.
2. It sends START_GAME, then asks for the attributes, and when they arrive it sends ENGAGE_BASE_STATION (0x58) last (`BlasterController.DataReceived`, `MatchController.OnBlasterScanForKnown`). The blaster now runs the match on its own and counts hits and knockouts. It drops the connection itself when it enters base mode, and the app expects that: `BlasterManager.OnBleDisconnect` moves a blaster from "engaging base mode" to "base mode" instead of reporting an error.
3. While a blaster is in this mode it says so in its Bluetooth advertisement. The manufacturer data is at least 12 bytes long and byte 11 holds the state: 0xDD normal, 0xAA game running, 0xEE game ending, 0xBB game over. The app calls blasters found this way "orphans" (`BlasterManager.OnEnterScanForAnyOrphan`).
4. When the game ends, the phone reconnects to each blaster ("call to regroup" in the app). For every other player it sends REQUEST_STAT_ON_PLAYER and gets back how many times that player hit it and knocked it out, and it asks REQUEST_GAME_STATUS for the shots fired. Putting those answers from every blaster together gives the full scoreboard.
5. DISENGAGE_BASE_STATION (0x59) puts the blaster back to normal.

Outside base mode, the blaster does not reconnect by itself. The phone keeps its own player's blaster connected and, when the link drops, tries again every 3 seconds (`BlasterController.BlasterConnectionLoop`). The test bench does the same for every blaster that is not in base mode.

In the official app every player brings a phone, and the phones talk to each other over Bluetooth, with one phone advertising its own service (`HostingManager`, `BaseModeProfile`, service UUIDs starting with `11111111-1111-1111-1111-1111111`). A web app cannot advertise or act as a Bluetooth server, so LibreLaser will do it another way: one phone connects to every blaster in turn to set it up and to collect the scores at the end. Base station mode makes that possible, because no blaster needs a phone during the game.

## Things a web app can and cannot do here

Web Bluetooth works in Chrome on Android, Windows, macOS, Linux and ChromeOS. It does not work in Safari, so on an iPhone or iPad the app would need a browser that adds it, such as Bluefy. A page can connect to several blasters at once, but each one has to be picked once from the browser's own device chooser, after which Chrome remembers the permission. Reading advertisements without connecting (`watchAdvertisements`) still needs a Chrome flag, so to check whether a blaster is in a game we will connect and ask it instead of reading byte 11.

## Still to find out on real blasters

- Whether the order above (setup, start, engage) is the one the blasters expect, and what the 0.1 second gap does if we skip it.
- The units of the GAME_SETUP fields, and what the unknown byte of REPORT_SHOT_FIRED means.
- The LED colour indexes, sound indexes and volume range.
- What firmware versions people's blasters have, and whether older ones answer all of this.
- Whether a blaster really hangs up on ENGAGE_BASE_STATION, as the app's code suggests, and whether it accepts a new connection while the game is still running.
- How long a blaster keeps its game stats after the game, and whether turning it off loses them.

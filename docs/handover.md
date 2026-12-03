# Handover

This file says where LibreLaser stands, so a new session (or a new person) can carry on without reading the whole history. Update it at the end of each working session, newest section first.

## 2026-12-04: first session

**Where it stands.** LibreLaser is a test bench, not an app yet. `index.html` connects to several Laser Ops Pro blasters over Web Bluetooth, logs every message both ways, sends any of the 38 known commands (or raw bytes), starts a long-play game in base station mode and collects the scores afterwards with retries. `node --test tests/protocol.test.js` passes. None of it has met a real blaster yet: the owner plans to connect several blasters on 2026-12-05.

**How we know the protocol.** Everything in `docs/PROTOCOL.md` was read from the official Android app (version 1.2.8). It is a Unity game whose logic is ordinary .NET code, and it was disassembled with `monodis` from Mono, which is installed on the owner's Mac. To look again, unzip the APK into a scratch folder (never into the repo) and run `monodis assets/bin/Data/Managed/Assembly-CSharp.dll`. The useful classes are `BlasterController` (every command and the report parser), `BlasterProfile` (the UUIDs), `BlasterManager` (scanning, reconnecting, orphans), `MatchControllerMPBaseStation` and `HostingManager` (the phone-to-phone hosting we do not copy). The APK itself stays out of the repo (`.gitignore` excludes `*.apk`), and so does anything else of Hasbro's.

**Decisions so far.**

- It will be a PWA, because the owner wants it in the browser. That means Chrome on Android or a computer. On an iPhone or iPad it needs a Web Bluetooth browser such as Bluefy.
- One phone talks to every blaster. The official app gave each player a phone and linked the phones over Bluetooth, but a web page cannot advertise or act as a Bluetooth host. One phone is also simpler for players.
- Start sends player and team, GAME_SETUP, START_GAME and then ENGAGE_BASE_STATION last, because the code says a blaster hangs up when it enters base station mode.
- Outside base station mode the page reconnects every 3 seconds, like the official app. Collecting scores goes one blaster at a time, gives up on a connect after 10 seconds, asks only for missing stats and goes round up to five times. This is meant to fix the slow, unreliable end-of-game resync the owner remembers from the official app.

**What to do next.** Follow the checklist in `docs/MANUAL.md` ("Testing on real blasters") with the owner's blasters, and keep the saved logs, because they are the evidence. The most important questions are these:

1. Does ENGAGE_BASE_STATION really make the blaster hang up?
2. Does the order setup, start, engage work?
3. Do the collected scores match what happened?
4. Does the blaster send trigger reports (0x49) outside a game? This decides whether new single-player games can be built.

Correct `PROTOCOL.md`, the manual and the matching diagram with whatever the logs show. After that, the roadmap (`docs/diagrams/roadmap.html`) turns the page into an installable PWA, adds a live game mode, and then new games, starting with a shooting gallery that uses the other blasters as targets.

**Ideas discussed but not started.** These are a shooting gallery using blasters as targets (LED and sound from the phone, REPORT_HIT for the score), games aimed with the phone's tilt sensors while it is clipped to a blaster, a cheap PC lightgun (tilt aiming plus the trigger over Bluetooth, sent to the PC over Wi-Fi, so it drifts and is not a true lightgun), a GPS radar for players who carry phones, and ESP32 boards around the field as listening posts for rough player zones. Blasters cannot be located from Bluetooth signal strength alone, because one phone gets no direction and the signal is too noisy.

**Loose ends.**

- The repo has no licence yet, so it is not open source in the legal sense until the owner picks one (MIT would match the Pocket apps' fonts and code rules).
- There is no PWA manifest or service worker yet.
- `watchAdvertisements` (to read a blaster's game state without connecting) needs a Chrome flag, so the page reconnects and asks instead.

**Working rules.** The owner's workspace rules apply. Commit as `utopick <310144039+utopick@users.noreply.github.com>` only, ask before pushing or anything else outward-facing, write docs in plain connected sentences, design for a phone first, and keep scratch work out of the repo. The diagrams were made with the diagram-design skill (the owner's utopick skin) and are plain HTML, so small edits can be made by hand.

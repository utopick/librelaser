# LibreLaser manual

This manual explains how LibreLaser fits together, so that anyone (including future us) can pick it up, test it on real blasters and keep improving it. Each section links to a diagram in `docs/diagrams/`. The diagrams are single HTML files, so open them in any browser. The byte-level details live in [PROTOCOL.md](PROTOCOL.md), and this manual only points to them.

Everything about the blasters here was read from the official app's code and has not been confirmed on real hardware yet. The section "Testing on real blasters" lists what to check first, and when a test proves something right or wrong, update PROTOCOL.md and the diagram that shows it.

## The big picture

LibreLaser is one web page that runs in Chrome. The phone connects to every blaster over Bluetooth Low Energy, which a web page can do through Web Bluetooth. The blasters shoot each other with infrared, and the phone never sees that light. It only learns about a hit when a blaster reports it over Bluetooth.

The official app worked differently. Every player had a phone, each phone talked to its own blaster, and the phones also talked to each other over Bluetooth, with one of them acting as the host. A web page cannot act as a Bluetooth host, so LibreLaser uses one phone for everybody. That also removes the step that made the old app's scores so slow to come back.

Diagram: [architecture.html](diagrams/architecture.html)

The pieces sit on top of each other like this. At the bottom is the infrared between blasters, then the blaster's own firmware, which keeps count of health, ammo and hits. Above that is the Bluetooth service with its two characteristics, then the protocol (one command byte followed by its values), and at the top is the page you tap.

Diagram: [layers.html](diagrams/layers.html)

## Starting a game

When you tap Add blaster, Chrome shows its own list of nearby blasters, and you pick one. The page connects, turns on notifications so the blaster can talk back, and asks it who it is (player ID, team, attributes, firmware and battery). Commands go out from a queue at most once every 0.1 seconds, because that is what the official app did.

When you tap Start, every connected blaster gets its player ID and team, then the game rules (GAME_SETUP), then the start command with the countdown, and finally the command for base station mode. The order matters. A blaster hangs up as soon as it enters base station mode, so anything sent after that would be lost. The official app expects that disconnect, and so does LibreLaser.

Diagram: [sequence-start.html](diagrams/sequence-start.html)

## A long play game, from one blaster's point of view

In base station mode the blaster plays the whole game on its own, at any distance from the phone, and nobody stays connected. While it plays, its Bluetooth advertisement carries a small marker that says whether the game is running, ending or over. When the game is over, the phone connects again to collect the scores, and a final command takes the blaster out of base station mode.

Outside base station mode the blaster does not reconnect by itself, so the page does it for the blaster. When the link drops or a connect fails, it tries again every 3 seconds until the blaster is back or you remove it from the list.

Diagram: [state-long-play.html](diagrams/state-long-play.html)

## Collecting the scores

Each blaster only knows what happened to itself: how many times each other player hit it and knocked it out, and how many shots it fired. The scoreboard is built by asking every blaster and adding the answers up, so a player's hits are the sum of what all the other blasters say about them.

The page goes through the blasters one at a time, because Android connects badly to several at once. It gives up on a connect after 10 seconds, asks each blaster only for the answers that are still missing, and goes round again, up to five rounds. If a blaster still has not answered after that, the page names it so you can bring it closer and tap Collect scores again.

Diagram: [flow-collect.html](diagrams/flow-collect.html)

## The protocol in bytes

Every message is a list of bytes. The first one says what the message is, and the rest are its values. Numbers that need two bytes are sent with the high byte first. There is no checksum or encryption. The packet diagram shows the two messages that matter most, GAME_SETUP, which sets the rules, and REPORT_HIT, which a blaster sends when it is hit. The full list of 38 commands and 20 reports is in [PROTOCOL.md](PROTOCOL.md).

Diagram: [packets.html](diagrams/packets.html)

## Where things are in the code

Everything runs from `index.html`, and there is no build step. Inside it, `script#proto` holds the protocol: the tables of commands and reports, the functions that turn them into bytes and back, and the scoreboard maths. It has no buttons or Bluetooth in it, which is why the tests can run it on their own. The second script holds everything else: connecting and retrying, the send queue, the blaster cards, the game buttons, the command picker and the log.

Some common changes:

1. To add or fix a command or report, edit `P.CMDS` or `P.REPORTS` in `script#proto`, then add a line to `tests/protocol.test.js` and update PROTOCOL.md.
2. To change what Start sends, edit the `$("start").onclick` handler, and keep ENGAGE_BASE_STATION last.
3. To change how scores are collected, edit `missing`, `complete` and the `$("collect").onclick` handler, and check that the scoreboard test still passes.
4. To change connection timing, edit `connectNow` (the 10 second timeout) and `retry` (the 3 second wait).

Diagram: [code-map.html](diagrams/code-map.html)

## Testing

Run `node --test tests/protocol.test.js` after any change to `script#proto`. It checks that commands become the right bytes, that bad values are refused, that short or unknown reports from a blaster never crash the page, and that the scoreboard adds up correctly.

To try the page on an Android phone, follow the steps in the [README](../README.md).

## Testing on real blasters

These are the questions only real blasters can answer, roughly in the order worth trying them. Save the log after each one, because the log is the evidence.

1. Do the blasters show up in Chrome's list with the normal Add blaster button, or only with Show all devices?
2. After connecting, do the info answers (player ID, attributes, firmware, battery) come back and decode sensibly?
3. Does Beep play a sound? This proves that commands reach the blaster.
4. Pull the trigger and press reload with no game running, and then again during a game. Do trigger and reload reports appear? This decides which new single-player games are possible.
5. Start a short game (2 minutes, 5 second countdown) with two blasters. Does each blaster count down, and does it hang up right after base station mode, as the code suggests?
6. Shoot each other, wait for the game to end, and tap Collect scores. Do the numbers match what happened?
7. Try a live game by sending START_GAME from the command picker without base station mode. Do hits show up on the phone as they happen?

## What comes next

The roadmap goes from what exists now (a test bench that has not met a real blaster yet), through checking the protocol on real blasters and turning the page into an installable app, to new games. Those include a shooting gallery that uses your other blasters as targets, games aimed with the phone's tilt sensors, a cheap PC lightgun, and a radar for players who carry phones.

Diagram: [roadmap.html](diagrams/roadmap.html)

## Keeping this up to date

When the code or our understanding of the blasters changes, update the text here, the matching diagram, and PROTOCOL.md together. The diagrams were made with the diagram-design skill and are plain HTML with inline SVG, so a small change, like a label or an extra step, can be edited by hand. A bigger change is easier to redraw with the same skill.

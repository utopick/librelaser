# LibreLaser

LibreLaser is a free, open-source replacement for the retired Laser Ops Pro phone app, so the blasters can still play linked games, run long games on their own and keep score. Right now it is a test bench: one web page that connects to several blasters over Web Bluetooth, logs every message they send and lets you send any command. What we know about the protocol is in [docs/PROTOCOL.md](docs/PROTOCOL.md), and [docs/MANUAL.md](docs/MANUAL.md) explains how everything fits together, with diagrams.

## Trying it on an Android phone

Web Bluetooth only works on a secure page, and `localhost` counts as one, so the easiest way is to serve the folder from the computer and let the phone reach it over USB:

1. In this folder, run `python3 -m http.server 8000`.
2. Plug in the phone with USB debugging on and run `adb reverse tcp:8000 tcp:8000`.
3. On the phone, open Chrome at `http://localhost:8000`.

Turn the blasters on, tap Add blaster once for each one and pick it from the list. If a blaster does not show up, try Show all devices. When something odd happens, tap Save log or Copy log, because the log is what tells us how the blasters really behave.

## Tests

`node --test tests/protocol.test.js` checks the protocol code inside `index.html`.

## Licence

LibreLaser is released under the [MIT licence](LICENSE).

## Not affiliated

This project has nothing to do with Hasbro, and none of their code, images or sounds are in it.

# ZENIX World

[Play](https://zenixworld.netlify.app/) · [Controls and local setup](README.md) · [Open work](PENDING_TASKS.md)

## Checkpoint 001 — Player portraits

The start and pause menus use matching Meshy portraits for Zenji, Phoenix and Both.
The selection changes who walks or rides without restarting the adventure.
The playable characters, cover art and save format stay unchanged.

The previous release, [98d26a8](https://github.com/mafiaporce-bit/zenixworld/commit/98d26a8a70ca7d7ee553c21f31871ea4f20ce656), introduced solo and paired play.
The numbered checkpoints in this file track releases independently of the save format.

## Where to make changes

- **Player picker.** `index.html` defines `#startPlayers` and `#pausePlayers`. `main.js` builds both radio groups. `selectPlayers()` synchronizes their selection, labels and cover. `game.css` styles the portraits.
- **Portrait assets.** `zenji-meshy.png` and `phoenix-meshy.png` are transparent 512 × 512 character renders from Meshy. Each has its own framing in `game.css`. The Both button reuses both images. Keep the local files so loading never depends on expiring download links.
- **Progress.** Player choice lives in `localStorage` under `infinite.zenji.players`. `checkpoint.js` saves the adventure separately under `infinite.zenji.checkpoint`. Keep the two independent when restoring a ride.
- **Gameplay.** `shift.js` coordinates movement and switching between activities. `pilot.js` handles input. `render.js` uses Three.js, with `cpu.js` as the Canvas fallback. The 3D characters use `zenji.js`, `phoenix.js` and `companion.js`.

## Release checks

1. Serve the repository root over HTTP as described in the README. No build step is required.
2. Test all three player choices in both menus on a phone-sized viewport in both orientations. Switch mid-ride, resume, then reload and continue. Verify the ride and selected players persist. Check both renderers and the browser console.
3. Update the checkpoint number and open work with each release. Commit related files together. Netlify publishes from `main`. Match its published commit to GitHub, then verify the live menus and assets.

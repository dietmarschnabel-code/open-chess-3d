# Open Chess 3D

Open-source 3D chess in the browser. Play against Stockfish, with online play against other people planned.

<p align="center">
  <img src="docs/screenshot.png" alt="Open Chess 3D: wooden 3D board with Staunton-style pieces, move list and menu" width="900">
</p>

Author: Dietmar Schnabel (`dietmar.schnabel<at>gmail.com`)
License: MIT (see `LICENSE`)

## Quick start

```bash
npm install     # also copies a single-threaded Stockfish WASM build to public/engine
npm run dev     # http://localhost:5173
npm run build   # production build in dist/
```

## Features

- 3D board with procedural wood or marble textures (or plain colours) and built-in Staunton-style pieces
- Full chess rules via `chess.js`: castling, en passant, promotion picker, draws
- Move list, undo (steps back to your turn against the computer), last-move highlight
- Synthesised sound effects (move, capture, check, game end), can be muted
- Computer opponent: Stockfish in a Web Worker, strength 0-20; or two players on one screen
- Orbit camera: drag to rotate, scroll to zoom; one-click views (White, Black, Top, Side)
- Captured pieces shrink and spin away; settings (mode, colour, strength, board, sound) are remembered
- 13 interface languages (English, German, Italian, Spanish, French, Portuguese, Dutch, Polish, Russian, Turkish, Japanese, Chinese (Simplified), Korean); the browser language is used on first start and the choice is remembered
- Adjustable colour tone of the white and black pieces (black always stays darker than white)
- Online play on Lichess (all platforms, personal API token) and FICS (freechess.org) in the desktop and Android apps (not in the browser version)
- Optional board coordinates (A-H, 1-8) and optional display of captured pieces
- Fireworks for a win and a gentle "play again" animation for a loss (can be switched off)
- Menu behind a three-dots button (closed by default on phones), resizable on wide screens; the status line stays visible in the top bar
- Installable as a PWA (works offline once loaded) and packaged with Tauri for desktop and Android

## Using your own glTF pieces

Put one file at `public/models/pieces.glb`. It must contain objects whose names include
`pawn`, `rook`, `knight`, `bishop`, `queen` and `king` (any case, one set). The app scales each
piece to a sensible height, centres it on its square and recolours it for white and black.
If the knight faces the wrong way, change `KNIGHT_YAW` in `src/pieces.ts`. Without the file the
built-in pieces are used. Check the licence of any model you add (CC0 sets are the safest choice
for an MIT project).

## Naming on Linux

The product name, binary, package, icon and desktop file are all the lowercase name `openchess3d`
(`src-tauri/tauri.conf.json`: `productName` and `mainBinaryName`). Linux desktops only show the application
icon when the desktop file, icon and window class use the same name, and mixed case or spaces break that.
The menu label stays "Open Chess 3D" through the custom desktop template `src-tauri/linux/openchess3d.desktop`,
which also sets `StartupWMClass=openchess3d`. After a build you can check the result with
`dpkg -c <file>.deb` or `rpm -qlp <file>.rpm`: you should see `/usr/share/applications/openchess3d.desktop`
and icons named `openchess3d.png`.

## Online play (Lichess)

Choose "Play online (Lichess)" in the menu. Create a personal API token at
<https://lichess.org/account/oauth/token> with the permission "Play games with the board API" (and "Create, accept,
decline challenges" if you want to challenge specific players) and paste it into the app, then press Connect and
Find opponent, or type a username under "Opponent username" and press Challenge player. Notes:

- Challenges that other players send you appear in the top bar with Accept and Decline buttons.
- Lichess only allows rapid, classical and correspondence games for apps like this one (estimated duration
  time + 40 x increment of at least 8 minutes, so 10+0 works and 5+3 does not).
- Engine assistance is strictly forbidden in these games. The computer opponent is a separate mode, and the
  app shows no hints or analysis during online games. Please play fair.
- "Remember token on this device" stores the token unencrypted in the app's local storage. Leave it off on
  shared computers, and revoke the token on Lichess if you lose a device.
- If requests fail with a CORS error in your environment, tell me: the app talks to the Lichess API
  directly from the browser/webview.

## Online play (FICS)

Choose "Play online (FICS)" in the menu (only shown in the Tauri desktop and Android apps). Leave the username
empty to log in as a guest (unrated games only), or enter a registered FICS name and password. Then press
Connect and Find opponent. FICS is a telnet server without encryption, so the password travels in clear text;
do not reuse a password from elsewhere. Browsers cannot open raw TCP connections, so the web/PWA version
does not offer this mode. The connection code is in `src-tauri/src/lib.rs` (socket) and `src/fics.ts` (protocol).

## Screenshots

The images in `docs/` are generated from the real app (headless Chromium, a scripted opening in `?demo` mode):

```bash
npm install
npx playwright install chromium
npm run screenshot        # writes docs/screenshot.png (desktop) and docs/screenshot-mobile.png (phone)
```

Or run the **Screenshots** workflow on GitHub (Actions tab), which commits the updated images.

<p align="center">
  <img src="docs/screenshot-mobile.png" alt="Open Chess 3D on a phone in portrait mode" width="260">
</p>

## Changelog

See `CHANGELOG.md` (also included in every web build and therefore in the apps). Bump the version in
`package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` together when you release.

## Adding a language

Add an entry to `LANGUAGES` and a full dictionary to `STRINGS` in `src/i18n.ts`. TypeScript reports any
missing key at build time. Optionally add the language's piece letters to `PIECE_LETTERS` so the move
list uses them (for example `D` for Dame in German).

## Desktop and Android apps (Tauri 2)

Requirements: Rust, plus the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
npm install
npx tauri icon public/icons/openchess3d-1024.png   # once: generates src-tauri/icons
npm run tauri dev                            # desktop window with hot reload
npm run tauri build                          # installers for your current OS
npm run tauri android init                   # once, needs Android SDK + NDK
npm run tauri android build -- --apk
```

The app identifier is in `src-tauri/tauri.conf.json` (`com.dietmarschnabel.openchess3d`); change it
before publishing to Google Play if you want a different one.

## Web / PWA

`npm run build` creates a static site in `dist/` (installable PWA, cached for offline use, including
the engine). Any static host works (GitHub Pages, Cloudflare Pages, Netlify, your own server). If it is
served from a sub-path, build with `npx vite build --base=/your-path/`.

## Releases (GitHub Actions)

`.github/workflows/release.yml` builds everything when you push a tag:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

It creates a **draft** release with: Linux (.deb, .rpm, AppImage), Windows (NSIS .exe and .msi),
macOS (.dmg for Apple Silicon and Intel), Android (.apk and .aab) and a zip of the static web build.
`ci.yml` runs a type check and build on every push.

Android signing is optional. Add these repository secrets to get signed files: `ANDROID_KEYSTORE_BASE64`
(base64 of your .jks), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
Without them the APK is unsigned and cannot be installed until you sign it.
macOS and Windows builds are unsigned too, so the OS shows a warning on first start.

## Roadmap

1. Lichess support (Board API with OAuth, works in the browser, desktop and Android) - suggested next step
2. Own online play via a small Node.js WebSocket server - on hold until hosting is decided
3. Saved games / PGN import and export, opening book, hints
4. Code signing for Windows and macOS, store releases

## Licensing note

The code in this repository is MIT. Stockfish is a separate project under GPLv3 and is
installed as a dev dependency; the copy in `public/engine` is not committed. If you
distribute a build that includes the engine files, the GPLv3 terms apply to those files.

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
- Optional board coordinates (A-H, 1-8)
- Menu behind a three-dots button (closed by default on phones); the status line stays visible in the top bar
- Installable as a PWA (works offline once loaded) and packaged with Tauri for desktop and Android

## Using your own glTF pieces

Put one file at `public/models/pieces.glb`. It must contain objects whose names include
`pawn`, `rook`, `knight`, `bishop`, `queen` and `king` (any case, one set). The app scales each
piece to a sensible height, centres it on its square and recolours it for white and black.
If the knight faces the wrong way, change `KNIGHT_YAW` in `src/pieces.ts`. Without the file the
built-in pieces are used. Check the licence of any model you add (CC0 sets are the safest choice
for an MIT project).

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
npx tauri icon public/icons/icon-1024.png   # once: generates src-tauri/icons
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

1. Online play: small Node.js WebSocket server (lobby, clocks, reconnect) - on hold until hosting is decided
2. Saved games / PGN import and export, opening book, hints
3. Code signing for Windows and macOS, store releases

## Licensing note

The code in this repository is MIT. Stockfish is a separate project under GPLv3 and is
installed as a dev dependency; the copy in `public/engine` is not committed. If you
distribute a build that includes the engine files, the GPLv3 terms apply to those files.

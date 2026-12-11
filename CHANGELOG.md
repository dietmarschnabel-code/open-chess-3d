# Changelog

All notable changes to Open Chess 3D are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.3.2]

### Added
- Win/lose celebration: when a game ends, a banner appears (vs. computer, two players, Lichess and FICS). A win
  starts a short fireworks display, a loss lets chess pieces drift down softly and gently pulses a "Play again"
  button, a draw shows a calm banner. "Play again" starts a new game, or a new search with the same settings
  when playing online. Can be switched off with "Win/lose animations" in the menu, and is reduced to the banner
  if the system asks for reduced motion. Esc or the close button dismisses it.
- Resizable menu on wide screens: drag the handle on the right edge to change the width and the handle on the
  bottom edge to change the height (arrow keys work on a focused handle, double-click resets). The size is
  remembered. On phones the menu stays a full-width bottom sheet.
- Optional "Captured pieces" display (menu checkbox, off by default, remembered): shows the pieces each side
  has lost, sorted by value, in the bottom left corner. Works in all modes (computer, two players, Lichess, FICS).
- Incoming challenges: a challenge sent to you by another player (Lichess or FICS) now appears in the top bar
  with "Accept" and "Decline" buttons, also while the menu is closed, with a short sound. Before this, such
  challenges were ignored by the app and could only be accepted on the Lichess website.
- Lichess challenges for other variants than standard chess are declined automatically.

### Changed
- The captured pieces display moved to the bottom right corner so it no longer overlaps the menu.

### Fixed
- FICS: moves did nothing after the game had started, so the game seemed to be stuck. The app sent
  "move e7e5", but FICS has no such command: moves are typed directly. FICS error replies such as
  "Illegal move" or "Command not found" are now shown in the status line, and the last server lines are kept in
  `window.__ficsLog` for debugging.

## [1.3.1]

### Added
- Both players' names (with Lichess ratings) are now shown next to the status during online games, with their
  clocks; your own side is highlighted. The names stay visible after the game ends.
- Challenge a specific player by username on Lichess and FICS ("Opponent username" + "Challenge player"),
  using the chosen time control. On Lichess the name field suggests matching users while you type. Lichess
  challenges need a token that also has the permission "Create, accept, decline challenges".
- The last opponent name is remembered.

### Changed
- Clocks moved from the status line to the player names.

### Fixed
- Links such as "Create token" did nothing in the desktop and Android apps (the embedded webview has no browser).
  They now open in the system's default browser through the Tauri opener plugin; if that fails, the link is
  copied to the clipboard and the status line says so.

## [1.3.0]

### Changed
- Version bumped to 1.3.0 (1.2.0 had already been released). No functional changes compared to 1.2.0.

## [1.2.0]

### Added
- Online play on Lichess (lichess.org) via the Board API, in the browser, desktop and Android apps: connect
  with a personal API token (scope "Play games with the board API", created at
  lichess.org/account/oauth/token), "Find opponent" with time and increment (rated or casual), live clocks,
  animated moves, resign (or abort in the first moves), offer/accept draw, resuming a game that is already
  running. Lichess only allows rapid and slower games for apps (estimated duration of at least 8 minutes,
  for example 10+0), and engine assistance is forbidden; the app offers none during online games.
- Optional "Remember token on this device" (stored unencrypted in the app's local storage, off by default).
- Interface texts for Lichess in German, Italian, Spanish and French (other languages show English).

### Changed
- The online panel is shared by Lichess and FICS (connect, time control, rated, find opponent, resign, draw).

## [1.1.0]

### Added
- Online play on the Free Internet Chess Server (FICS, freechess.org) in the desktop and Android apps:
  guest or registered login, "Find opponent" with time and increment (rated games for registered users),
  resign, offer/accept draw, live clocks, animated server moves. FICS uses an unencrypted telnet connection
  over a raw TCP socket, so this mode is not available in the browser/PWA version, and the password is sent
  unencrypted (use a throwaway password). The password is never saved.
- Interface texts for online play in German, Italian, Spanish and French (other languages show English).

## [1.0.3]

### Added
- Adjustable piece colours: two sliders in the menu set the tone of the white and the black pieces along a
  path from white through pale yellow, ivory and gold to brown and black, with a colour swatch next to each
  slider and a button to reset. Black can never become lighter than white: the sliders keep a minimum gap
  and the other slider gives way. The setting is remembered and translated in all 13 languages.
- Screenshots in the README, generated from the real app with `npm run screenshot` (or the "Screenshots"
  GitHub workflow). Opening the app with `?demo` plays a short scripted opening for this purpose.

### Changed
- Better visibility of the white pieces: they now default to a soft pale yellow instead of near white, and
  the light squares (wood, marble and plain) are slightly darker, so the pieces stand out from the board.
- Everything now uses the lowercase name `openchess3d`: product name, binary, Rust crate, npm package, icon
  files and release asset names. This makes the application icon display correctly on Linux, where the
  desktop file, icon and window class must share one name. The menu label stays "Open Chess 3D" through a
  custom desktop template (`src-tauri/linux/openchess3d.desktop`) that also sets `StartupWMClass`.
  If an older package named `open-chess-3d` is installed, remove it before installing the new one.

### Fixed
- `npm run screenshot` timing out: the demo now stops continuous rendering after the last move, and the
  script allows more time. `SCREENSHOT_GPU=1` uses the real GPU instead of software rendering.
- Build warning about large chunks: Three.js is now a separate chunk and the limit is raised.

## [1.0.2]

### Added
- Optional board coordinates: a "Coordinates" checkbox in the menu shows the letters A-H and numbers 1-8
  around the board. The labels face the camera, so they read correctly from the white side, the black side
  and any rotated view. Off by default; the choice is remembered.
- Translation of the new option in all 13 languages.

### Changed
- Version bumped to 1.0.2.

## [1.0.1]

### Added
- Three-dots menu button in a new top bar that shows and hides the settings panel. On phones and narrow
  screens the panel opens as a bottom sheet and is closed by default; it also closes with a tap outside,
  the Esc key, "New game" and "Undo". On wide screens it starts open.
- The status line (whose turn, check, checkmate) now lives in the top bar and stays visible with the menu closed.
- App version shown at the bottom of the menu.
- This changelog, shipped with every web build (`CHANGELOG.md`).
- Translation of the new menu button in all 13 languages.

### Changed
- In portrait orientation the camera widens automatically so the whole board is visible.
- Release workflow: updated Android SDK setup action (v4) to fix the Android build, and an existing release
  for a tag is now reused instead of causing an error.
- Version bumped to 1.0.1.

## [1.0.0]

### Added
- 3D board (Three.js) with procedural wood and marble textures and built-in Staunton-style pieces;
  optional glTF piece set.
- Full chess rules (chess.js): castling, en passant, promotion picker, draw detection, move list, undo,
  last-move highlight.
- Computer opponent (Stockfish WASM in a Web Worker) with adjustable strength; two-player mode on one screen.
- Capture animations, camera presets, synthesised sound effects, saved settings.
- 13 interface languages: English, German, Italian, Spanish, French, Portuguese, Dutch, Polish, Russian,
  Turkish, Japanese, Chinese (Simplified), Korean.
- PWA (installable, offline) and Tauri 2 packaging for Linux, Windows, macOS and Android with GitHub Actions
  release builds.

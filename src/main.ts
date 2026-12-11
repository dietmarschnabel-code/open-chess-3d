import './style.css';
import { Chess, type Color } from 'chess.js';
import { Board3D } from './board3d';
import { Engine } from './engine';
import { initPieces, setPieceColors } from './pieces';
import { showOutcome, clearOutcome } from './celebrate';
import { DEFAULT_WHITE, DEFAULT_BLACK, constrain, cssColor } from './tone';
import { sound } from './sound';
import { FicsClient, isTauri, type Style12 } from './fics';
import type { IncomingChallenge } from './types';
import { LichessClient, type LichessGameInfo, type LichessState } from './lichess';
import { LANGUAGES, type Lang, t, tf, setLanguage, detectLanguage, applyTranslations, localizeSan } from './i18n';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const modeEl = $<HTMLSelectElement>('mode');
const colorEl = $<HTMLSelectElement>('color');
const levelEl = $<HTMLInputElement>('level');
const levelOut = $<HTMLOutputElement>('levelOut');
const styleEl = $<HTMLSelectElement>('style');
const soundEl = $<HTMLInputElement>('sound');
const statusEl = $('status');
const movesEl = $('moves');
const promoEl = $('promo');
const langEl = $<HTMLSelectElement>('lang');
const coordsEl = $<HTMLInputElement>('coords');
const capturedToggleEl = $<HTMLInputElement>('capturedToggle');
const celebrationsEl = $<HTMLInputElement>('celebrations');
const capturedEl = $('captured');
const lostWEl = $('lostW');
const lostBEl = $('lostB');
const PIECE_GLYPH: Record<string, string> = { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const PIECE_ORDER = ['q', 'r', 'b', 'n', 'p'];
const whiteToneEl = $<HTMLInputElement>('whiteTone');
const blackToneEl = $<HTMLInputElement>('blackTone');
for (const [code, name] of Object.entries(LANGUAGES)) langEl.add(new Option(name, code));

// ---- Menu (three-dots button): panel is hidden by default on narrow / portrait screens ----
const menuBtn = $('menuBtn');
const panelEl = $('panel');
const scrimEl = $('scrim');
const narrow = window.matchMedia('(max-width: 700px)');
function setMenu(open: boolean) {
  panelEl.classList.toggle('closed', !open);
  scrimEl.hidden = !open; // the scrim is only displayed on narrow screens (see CSS)
  menuBtn.setAttribute('aria-expanded', String(open));
}
menuBtn.addEventListener('click', () => setMenu(panelEl.classList.contains('closed')));
scrimEl.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); clearOutcome(); } });
setMenu(!narrow.matches);
const closeMenuOnPhone = () => { if (narrow.matches) setMenu(false); };

// ---- Resizable menu (desktop): drag the handles on the right / bottom edge; double-click resets ----
function setPanelSize(w: number | null, h: number | null) {
  if (w !== null) panelEl.style.width = `${Math.round(Math.min(Math.max(w, 220), Math.min(window.innerWidth * 0.6, 640)))}px`;
  if (h !== null) panelEl.style.height = `${Math.round(Math.min(Math.max(h, 160), window.innerHeight - 90))}px`;
}
function makeResizable(grip: HTMLElement, axis: 'w' | 'h') {
  grip.addEventListener('pointerdown', (e: PointerEvent) => {
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    const r = panelEl.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY;
    const move = (ev: PointerEvent) =>
      axis === 'w' ? setPanelSize(r.width + ev.clientX - x0, null) : setPanelSize(null, r.height + ev.clientY - y0);
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      saveSettings();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
  });
  grip.addEventListener('dblclick', () => {
    if (axis === 'w') panelEl.style.width = '';
    else panelEl.style.height = '';
    saveSettings();
  });
  grip.addEventListener('keydown', (e: KeyboardEvent) => {
    const r = panelEl.getBoundingClientRect();
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 20 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -20 : 0;
    if (!step) return;
    e.preventDefault();
    if (axis === 'w') setPanelSize(r.width + step, null);
    else setPanelSize(null, r.height + step);
    saveSettings();
  });
}
makeResizable($('gripW'), 'w');
makeResizable($('gripH'), 'h');

const game = new Chess();
const board = new Board3D($('stage'), onSquare);
const engine = new Engine();
let engineOk = true;
engine.ready.catch((e) => { engineOk = false; console.error(e); statusEl.textContent = t('engineMissing'); });

// ---- Piece colours: black may never become lighter than white (see tone.ts) ----
function applyTones(moved: 'w' | 'b' | null) {
  const [w, b] = constrain(Number(whiteToneEl.value), Number(blackToneEl.value), moved);
  whiteToneEl.value = String(w);
  blackToneEl.value = String(b);
  $('whiteSwatch').style.background = cssColor(w);
  $('blackSwatch').style.background = cssColor(b);
  setPieceColors(w, b);
}

// ---- Saved settings (localStorage) ----
const SETTINGS_KEY = 'open-chess-3d.settings';
const setSelect = (el: HTMLSelectElement, v: unknown) => {
  if (typeof v === 'string' && [...el.options].some((o) => o.value === v)) el.value = v;
};
function loadSettings() {
  let lang: string = detectLanguage(); // browser language unless the user chose one before
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    setSelect(modeEl, s.mode);
    setSelect(colorEl, s.color);
    setSelect(styleEl, s.style);
    if (typeof s.level === 'string' && Number(s.level) >= 0 && Number(s.level) <= 20) levelEl.value = s.level;
    if (typeof s.sound === 'boolean') soundEl.checked = s.sound;
    if (typeof s.coords === 'boolean') coordsEl.checked = s.coords;
    if (typeof s.captured === 'boolean') capturedToggleEl.checked = s.captured;
    if (typeof s.celebrations === 'boolean') celebrationsEl.checked = s.celebrations;
    if (typeof s.panelW === 'number' && s.panelW > 0) setPanelSize(s.panelW, null);
    if (typeof s.panelH === 'number' && s.panelH > 0) setPanelSize(null, s.panelH);
    if (typeof s.whiteTone === 'number') whiteToneEl.value = String(s.whiteTone);
    if (typeof s.blackTone === 'number') blackToneEl.value = String(s.blackTone);
    if (typeof s.ficsUser === 'string') ficsUserEl.value = s.ficsUser.slice(0, 17);
    if (typeof s.opponent === 'string') onlineOpponentEl.value = s.opponent.slice(0, 30);
    if (typeof s.lichessToken === 'string' && s.lichessToken) { lichessTokenEl.value = s.lichessToken; lichessRememberEl.checked = true; }
    if (typeof s.lang === 'string' && s.lang in LANGUAGES) lang = s.lang;
  } catch { /* ignore broken or unavailable storage */ }
  langEl.value = lang;
  setLanguage(lang as Lang);
  applyTranslations();
  levelOut.textContent = levelEl.value;
  board.setStyle(styleEl.value as 'wood' | 'marble' | 'flat');
  sound.enabled = soundEl.checked;
  board.setCoordinates(coordsEl.checked);
  applyTones(null);
}
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      mode: modeEl.value, color: colorEl.value, style: styleEl.value, level: levelEl.value, sound: soundEl.checked, coords: coordsEl.checked, captured: capturedToggleEl.checked, celebrations: celebrationsEl.checked, lang: langEl.value,
      panelW: parseInt(panelEl.style.width) || 0, panelH: parseInt(panelEl.style.height) || 0,
      whiteTone: Number(whiteToneEl.value), blackTone: Number(blackToneEl.value), ficsUser: ficsUserEl.value, // never the FICS password
      opponent: onlineOpponentEl.value,
      lichessToken: lichessRememberEl.checked ? lichessTokenEl.value : '', // only if the user ticked "remember"
    }));
  } catch { /* ignore */ }
}

let selected: string | null = null;
let thinking = false;
let gameId = 0; // lets us ignore an engine answer that arrives after "New game"
let pending: { from: string; to: string } | null = null;

const vsComputer = () => modeEl.value === 'cpu';
const humanColor = (): Color => colorEl.value as Color;
const isHumanTurn = () => (isOnline() ? onlinePlaying && game.turn() === onlineColor : !vsComputer() || game.turn() === humanColor());
const lastMove = () => {
  const h = game.history({ verbose: true });
  return h.length ? h[h.length - 1] : null;
};
const engineToMove = () => vsComputer() && !game.isGameOver() && game.turn() !== humanColor();

// ---- Online play: Lichess (browser, desktop, Android) and FICS (Tauri apps only) ----
const onlineEl = $('online');
const ficsLoginEl = $('ficsLogin');
const lichessLoginEl = $('lichessLogin');
const ficsUserEl = $<HTMLInputElement>('ficsUser');
const ficsPassEl = $<HTMLInputElement>('ficsPass');
const lichessTokenEl = $<HTMLInputElement>('lichessToken');
const lichessRememberEl = $<HTMLInputElement>('lichessRemember');
const onlineConnectBtn = $<HTMLButtonElement>('onlineConnect');
const onlineSeekBtn = $<HTMLButtonElement>('onlineSeek');
const onlineResignBtn = $<HTMLButtonElement>('onlineResign');
const onlineDrawBtn = $<HTMLButtonElement>('onlineDraw');
const onlineRatedEl = $<HTMLInputElement>('onlineRated');
const onlineMinEl = $<HTMLInputElement>('onlineMin');
const onlineIncEl = $<HTMLInputElement>('onlineInc');
const onlineOpponentEl = $<HTMLInputElement>('onlineOpponent');
const onlineChallengeBtn = $<HTMLButtonElement>('onlineChallenge');
const opponentNamesEl = $('opponentNames');
const playersEl = $('players');
const challengesEl = $('challenges');
const pwEl = $('pw');
const pbEl = $('pb');
let fics: FicsClient | null = null;
let lichess: LichessClient | null = null;
let onlineColor: Color | null = null;
let onlinePlaying = false;
let ficsGameNo = -1;
let lichessInitialFen = 'startpos';
let clocks = { w: 0, b: 0, at: 0, turn: 'w' as Color };
let onlineNames = { w: '', b: '' };
const incoming = new Map<string, IncomingChallenge>(); // challenges others sent to us

function isFics() { return modeEl.value === 'fics'; }
function isLichess() { return modeEl.value === 'lichess'; }
function isOnline() { return isFics() || isLichess(); }
const isConnected = () => !!(fics || lichess);

const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
/** Player names with clocks, always visible next to the status while an online game exists. */
function renderPlayers() {
  const show = isOnline() && onlineNames.w !== '';
  playersEl.hidden = !show;
  if (!show) return;
  const el = (Date.now() - clocks.at) / 1000;
  const clock = (side: Color) => (onlinePlaying ? '  ' + fmtClock(clocks[side] - (clocks.turn === side ? el : 0)) : '');
  pwEl.textContent = `♔ ${onlineNames.w}${clock('w')}`;
  pbEl.textContent = `♚ ${onlineNames.b}${clock('b')}`;
  pwEl.classList.toggle('me', onlineColor === 'w');
  pbEl.classList.toggle('me', onlineColor === 'b');
}
setInterval(() => { if (isOnline()) renderPlayers(); }, 1000);

function updateOnlineUi() {
  const on = isOnline();
  onlineEl.hidden = !on;
  ficsLoginEl.hidden = !isFics();
  lichessLoginEl.hidden = !isLichess();
  colorEl.closest('label')!.hidden = on;
  levelEl.closest('label')!.hidden = on;
  ($('newgame') as HTMLButtonElement).disabled = on;
  ($('undo') as HTMLButtonElement).disabled = on;
  onlineConnectBtn.textContent = t(isConnected() ? 'ficsDisconnect' : 'ficsConnect');
  onlineSeekBtn.disabled = !isConnected() || onlinePlaying;
  onlineResignBtn.disabled = !onlinePlaying;
  onlineDrawBtn.disabled = !onlinePlaying;
  onlineRatedEl.disabled = isFics() ? !ficsUserEl.value.trim() : false; // FICS guests cannot play rated games
  onlineChallengeBtn.disabled = !isConnected() || onlinePlaying;
  renderChallenges();
  renderPlayers();
}

function onlineStop() {
  const f = fics, l = lichess;
  fics = null;
  lichess = null;
  f?.disconnect();
  l?.disconnect();
  onlinePlaying = false;
  ficsGameNo = -1;
  onlineNames = { w: '', b: '' };
  incoming.clear();
  clearOutcome();
}

/** Plays a move reported by the server (animated, with sound). */
function applyServerMove(from: string, to: string, promotion?: string) {
  const mv = game.move({ from, to, promotion });
  board.applyMove(mv);
  board.setLastMove(mv);
  sound.play(game.isCheckmate() || game.isDraw() ? 'end' : game.inCheck() ? 'check' : /[ce]/.test(mv.flags) ? 'capture' : 'move');
}

function startOnlineGame(color: Color, fen?: string) {
  onlineColor = color;
  onlinePlaying = true;
  incoming.clear();
  clearOutcome();
  if (fen && fen !== 'startpos') game.load(fen);
  else game.reset();
  selected = null;
  board.setPosition(game.fen());
  board.setLastMove(null);
  board.setSide(color);
}

// ---- Incoming challenges (shown in the top bar, so they are visible with the menu closed) ----
const challengeLabel = (c: IncomingChallenge) =>
  tf(c.rated ? 'challengeRated' : 'challengeCasual', { name: c.from + (c.rating ? ` (${c.rating})` : ''), tc: c.tc });

function renderChallenges() {
  challengesEl.replaceChildren();
  challengesEl.hidden = incoming.size === 0 || onlinePlaying;
  for (const c of incoming.values()) {
    const row = document.createElement('div');
    row.className = 'challenge';
    const text = document.createElement('span');
    text.textContent = challengeLabel(c);
    const mk = (label: string, accept: boolean, secondary: boolean) => {
      const b = document.createElement('button');
      b.textContent = label;
      if (secondary) b.className = 'secondary';
      b.addEventListener('click', () => {
        incoming.delete(c.id);
        const client = fics ?? lichess;
        if (accept) client?.accept(c.id);
        else client?.decline(c.id);
        renderChallenges();
      });
      return b;
    };
    row.append(text, mk(t('accept'), true, false), mk(t('decline'), false, true));
    challengesEl.append(row);
  }
}

function onIncomingChallenge(c: IncomingChallenge) {
  if (onlinePlaying) return; // one game at a time
  incoming.set(c.id, c);
  sound.play('check');
  renderChallenges();
}
function onChallengeGone(id: string) {
  incoming.delete(id);
  renderChallenges();
}

// ---- FICS ----
function onFicsPosition(s: Style12) {
  const mine: Color = (s.relation === 1) === (s.side === 'w') ? 'w' : 'b';
  const fresh = s.gameNo !== ficsGameNo;
  ficsGameNo = s.gameNo;
  onlineColor = mine;
  onlinePlaying = true;
  onlineNames = { w: s.white, b: s.black };
  clocks = { w: s.whiteTime, b: s.blackTime, at: Date.now(), turn: s.side };
  try {
    if (fresh) {
      startOnlineGame(mine, s.fen);
    } else {
      // Find the legal move that leads to the position the server reports, so it can be animated.
      const m = game.moves({ verbose: true }).find((x) => {
        const g = new Chess(game.fen());
        g.move({ from: x.from, to: x.to, promotion: x.promotion });
        return g.fen().split(' ')[0] === s.placement;
      });
      if (m) applyServerMove(m.from, m.to, m.promotion);
      else if (game.fen().split(' ')[0] !== s.placement) {
        game.load(s.fen); // out of sync: take the server's position
        board.setPosition(game.fen());
      }
    }
  } catch (e) {
    console.error(e);
  }
  renderMoves();
  updateStatus();
  updateOnlineUi();
}

// ---- Lichess ----
function onLichessGame(g: LichessGameInfo) {
  lichessInitialFen = g.initialFen;
  onlineNames = { w: g.white, b: g.black };
  startOnlineGame(g.color, g.initialFen);
  renderMoves();
  statusEl.textContent = tf('ficsGameStart', { white: g.white, black: g.black });
  updateOnlineUi();
}

function lichessResult(s: LichessState): string {
  const winner = s.winner === 'white' ? t('whiteWins') : s.winner === 'black' ? t('blackWins') : '';
  const reasons: Record<string, string> = {
    mate: t('lichessMate'), resign: t('lichessResign'), timeout: t('lichessTimeout'), outoftime: t('lichessTimeout'),
    stalemate: t('lichessStalemate'), aborted: t('lichessAborted'), noStart: t('lichessAborted'), draw: t('draw'),
  };
  return [reasons[s.status] ?? t('lichessOver'), winner].filter(Boolean).join(' ');
}

function onLichessState(s: LichessState) {
  try {
    const have = game.history().length;
    if (s.moves.length === have + 1) {
      const u = s.moves[have];
      applyServerMove(u.slice(0, 2), u.slice(2, 4), u[4]);
    } else if (s.moves.length !== have) {
      // Out of sync (resumed game, reconnect): replay everything from the start position.
      startOnlineGame(onlineColor ?? 'w', lichessInitialFen);
      for (const u of s.moves) game.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      board.setPosition(game.fen());
      const last = game.history({ verbose: true }).pop();
      board.setLastMove(last ?? null);
    }
  } catch (e) {
    console.error(e);
  }
  clocks = { w: s.wtime / 1000, b: s.btime / 1000, at: Date.now(), turn: game.turn() };
  renderMoves();
  if (s.status !== 'created' && s.status !== 'started') {
    onlinePlaying = false;
    statusEl.textContent = lichessResult(s);
    if (s.winner) announceOutcome((s.winner === 'white') === (onlineColor === 'w') ? 'win' : 'lose');
    else if (s.status !== 'aborted' && s.status !== 'noStart') announceOutcome('draw');
  } else {
    onlinePlaying = true;
    updateStatus();
  }
  updateOnlineUi();
}

// ---- Moves and buttons ----
function sendOnlineMove(from: string, to: string, promotion: string) {
  const m = game.moves({ verbose: true }).find((x) => x.from === from && x.to === to && (!x.promotion || x.promotion === promotion));
  if (!m) return;
  selected = null;
  board.highlight(null, []);
  if (isFics()) fics?.sendMove(m.san.replace(/[+#]/g, ''));
  else lichess?.sendMove(m.from + m.to + (m.promotion ?? ''));
}

onlineConnectBtn.addEventListener('click', async () => {
  if (isConnected()) {
    onlineStop();
    statusEl.textContent = t('ficsClosed');
    updateOnlineUi();
    return;
  }
  if (isFics()) {
    const client: FicsClient = new FicsClient({
      status: (kind, name) => {
        statusEl.textContent = {
          connecting: tf('ficsConnecting', { service: 'FICS' }), connected: tf('ficsConnected', { name: name ?? '' }),
          seeking: t('ficsSeeking'), challenged: tf('challengeSent', { name: name ?? '' }), closed: t('ficsClosed'), failed: t('ficsFailed'), loginFailed: t('ficsLoginFailed'),
        }[kind];
        updateOnlineUi();
      },
      position: onFicsPosition,
      gameStart: (white, black) => { statusEl.textContent = tf('ficsGameStart', { white, black }); },
      gameEnd: (text, result) => {
        onlinePlaying = false;
        statusEl.textContent = text;
        updateOnlineUi();
        if (result === '1-0' || result === '0-1') announceOutcome((result === '1-0') === (onlineColor === 'w') ? 'win' : 'lose');
        else if (result === '1/2-1/2') announceOutcome('draw');
      },
      notice: (text) => { statusEl.textContent = text; },
      challenge: onIncomingChallenge,
      challengeGone: onChallengeGone,
      closed: () => { if (fics === client) fics = null; onlinePlaying = false; updateOnlineUi(); },
    });
    fics = client;
    updateOnlineUi();
    await client.connect(ficsUserEl.value, ficsPassEl.value);
  } else {
    const token = lichessTokenEl.value.trim();
    if (!token) { statusEl.textContent = t('lichessTokenMissing'); return; }
    const client: LichessClient = new LichessClient({
      status: (kind, info) => {
        statusEl.textContent = {
          connecting: tf('ficsConnecting', { service: 'Lichess' }), connected: tf('ficsConnected', { name: info ?? '' }),
          seeking: t('ficsSeeking'), failed: t('ficsFailed'), loginFailed: t('ficsLoginFailed'),
          challenged: tf('challengeSent', { name: info ?? '' }), tooFast: t('lichessTooFast'), error: tf('lichessError', { text: info ?? '' }),
        }[kind];
        updateOnlineUi();
      },
      game: onLichessGame,
      state: onLichessState,
      notice: () => { statusEl.textContent = t('lichessDrawOffered'); },
      challenge: onIncomingChallenge,
      challengeGone: onChallengeGone,
      closed: () => { if (lichess === client) lichess = null; onlinePlaying = false; updateOnlineUi(); },
    });
    lichess = client;
    updateOnlineUi();
    await client.connect(token);
  }
});
onlineSeekBtn.addEventListener('click', () =>
  (fics ?? lichess)?.seek(Number(onlineMinEl.value), Number(onlineIncEl.value), onlineRatedEl.checked),
);
onlineResignBtn.addEventListener('click', () => (fics ?? lichess)?.resign());
onlineDrawBtn.addEventListener('click', () => (fics ?? lichess)?.draw());
onlineChallengeBtn.addEventListener('click', () => {
  const name = onlineOpponentEl.value.trim();
  if (!name) { statusEl.textContent = t('opponentMissing'); return; }
  (fics ?? lichess)?.challenge(name, Number(onlineMinEl.value), Number(onlineIncEl.value), onlineRatedEl.checked);
});
// Name suggestions while typing (Lichess has a public player search; FICS does not).
let suggestTimer = 0;
onlineOpponentEl.addEventListener('input', () => {
  window.clearTimeout(suggestTimer);
  const term = onlineOpponentEl.value.trim();
  if (!isLichess() || term.length < 3) { opponentNamesEl.replaceChildren(); return; }
  suggestTimer = window.setTimeout(async () => {
    const names = await LichessClient.autocomplete(term);
    opponentNamesEl.replaceChildren(...names.map((n) => Object.assign(document.createElement('option'), { value: n })));
  }, 300);
});
ficsUserEl.addEventListener('input', updateOnlineUi);

function updateStatus() {
  renderPlayers();
  if (isOnline() && !onlinePlaying) return;
  if (game.isCheckmate()) statusEl.textContent = t(game.turn() === 'w' ? 'win_b' : 'win_w');
  else if (game.isDraw()) statusEl.textContent = t('draw');
  else {
    statusEl.textContent = [t(game.turn() === 'w' ? 'toMove_w' : 'toMove_b'), game.inCheck() ? t('check') : '', thinking ? t('thinking') : '']
      .filter(Boolean)
      .join(' ');
  }
}

function renderMoves() {
  const h = game.history();
  movesEl.innerHTML = '';
  for (let i = 0; i < h.length; i += 2) {
    const li = document.createElement('li');
    li.textContent = localizeSan(h[i]) + (h[i + 1] ? '   ' + localizeSan(h[i + 1]) : '');
    movesEl.appendChild(li);
  }
  movesEl.scrollTop = movesEl.scrollHeight;
  renderCaptured();
}

/** Optional display of the pieces each side has lost, taken from the capture moves of the game. */
function renderCaptured() {
  const lost: Record<Color, string[]> = { w: [], b: [] };
  for (const m of game.history({ verbose: true })) if (m.captured) lost[m.color === 'w' ? 'b' : 'w'].push(m.captured);
  const fmt = (a: string[]) => a.sort((x, y) => PIECE_ORDER.indexOf(x) - PIECE_ORDER.indexOf(y)).map((p) => PIECE_GLYPH[p]).join('');
  lostWEl.textContent = fmt(lost.w);
  lostBEl.textContent = fmt(lost.b);
  lostWEl.hidden = lost.w.length === 0;
  lostBEl.hidden = lost.b.length === 0;
  capturedEl.hidden = !capturedToggleEl.checked || (lost.w.length === 0 && lost.b.length === 0);
}

function closePromo() { pending = null; promoEl.hidden = true; }

/** Banner plus fireworks (win) or falling pieces (loss); "Play again" starts a new game or a new search. */
function announceOutcome(kind: 'win' | 'lose' | 'draw', titleOverride?: string) {
  if (!celebrationsEl.checked) return;
  showOutcome({
    kind,
    title: titleOverride ?? t(kind === 'win' ? 'youWin' : kind === 'lose' ? 'loseTitle' : 'drawTitle'),
    subtitle: t(kind === 'win' ? 'winSub' : kind === 'lose' ? 'loseSub' : 'drawSub'),
    action: t('playAgain'),
    closeLabel: t('closeLabel'),
    onAction: () => {
      clearOutcome();
      if (!isOnline()) newGame();
      else if (isConnected() && !onlinePlaying) onlineSeekBtn.click(); // new search with the same settings
      else setMenu(true);
    },
  });
}

function checkLocalGameEnd() {
  if (!game.isGameOver()) return;
  if (game.isCheckmate()) {
    const winner: Color = game.turn() === 'w' ? 'b' : 'w';
    if (vsComputer()) announceOutcome(winner === humanColor() ? 'win' : 'lose');
    else announceOutcome('win', t(winner === 'w' ? 'whiteWins' : 'blackWins'));
  } else {
    announceOutcome('draw');
  }
}

function newGame() {
  clearOutcome();
  gameId++;
  thinking = false;
  closePromo();
  game.reset();
  selected = null;
  board.setPosition(game.fen());
  board.setLastMove(null);
  board.setSide(vsComputer() ? humanColor() : 'w');
  renderMoves();
  updateStatus();
  if (isOnline() && !onlinePlaying) statusEl.textContent = '';
  if (engineToMove()) void engineMove();
}

function onSquare(sq: string) {
  if (!promoEl.hidden || thinking || game.isGameOver() || !isHumanTurn()) return;
  if (selected) {
    const cands = game.moves({ square: selected as never, verbose: true }).filter((m) => m.to === sq);
    if (cands.length) {
      if (cands[0].promotion) { pending = { from: selected, to: sq }; promoEl.hidden = false; }
      else play(selected, sq);
      return;
    }
  }
  const piece = game.get(sq as never);
  if (piece && piece.color === game.turn()) {
    selected = sq;
    board.highlight(sq, game.moves({ square: sq as never, verbose: true }).map((m) => m.to));
  } else {
    selected = null;
    board.highlight(null, []);
  }
}

function play(from: string, to: string, promotion = 'q') {
  if (isOnline()) { sendOnlineMove(from, to, promotion); return; }
  const move = game.move({ from, to, promotion });
  selected = null;
  board.applyMove(move);
  board.setLastMove(move);
  sound.play(
    game.isCheckmate() || game.isDraw() ? 'end' : game.inCheck() ? 'check' : /[ce]/.test(move.flags) ? 'capture' : 'move',
  );
  renderMoves();
  updateStatus();
  checkLocalGameEnd();
  if (engineToMove()) void engineMove();
}

async function engineMove() {
  if (!engineOk) return;
  const id = gameId;
  thinking = true;
  updateStatus();
  try {
    const uci = await engine.bestMove(game.fen(), 700);
    if (id !== gameId) return; // game was restarted meanwhile
    thinking = false;
    play(uci.slice(0, 2), uci.slice(2, 4), uci[4] ?? 'q');
  } catch (e) {
    thinking = false;
    console.error(e);
    statusEl.textContent = t('engineError');
  }
}

function undo() {
  if (isOnline() || thinking || !game.history().length) return;
  closePromo();
  clearOutcome();
  game.undo();
  // Against the computer, step back to the human's turn (normally two plies).
  if (vsComputer() && game.turn() !== humanColor() && game.history().length) game.undo();
  selected = null;
  board.setPosition(game.fen());
  board.setLastMove(lastMove());
  renderMoves();
  updateStatus();
  if (engineToMove()) void engineMove();
}

promoEl.querySelectorAll<HTMLButtonElement>('button[data-p]').forEach((b) =>
  b.addEventListener('click', () => {
    if (!pending) return;
    const { from, to } = pending;
    closePromo();
    play(from, to, b.dataset.p!);
  }),
);
$('promoCancel').addEventListener('click', closePromo);
$('undo').addEventListener('click', () => { undo(); closeMenuOnPhone(); });
$('newgame').addEventListener('click', () => { newGame(); closeMenuOnPhone(); });
modeEl.addEventListener('change', () => {
  onlineStop();
  updateOnlineUi();
  newGame();
});
colorEl.addEventListener('change', newGame);
styleEl.addEventListener('change', () => board.setStyle(styleEl.value as 'wood' | 'marble' | 'flat'));
soundEl.addEventListener('change', () => (sound.enabled = soundEl.checked));
coordsEl.addEventListener('change', () => board.setCoordinates(coordsEl.checked));
capturedToggleEl.addEventListener('change', renderCaptured);
whiteToneEl.addEventListener('input', () => applyTones('w'));
blackToneEl.addEventListener('input', () => applyTones('b'));
$('toneReset').addEventListener('click', () => {
  whiteToneEl.value = String(DEFAULT_WHITE);
  blackToneEl.value = String(DEFAULT_BLACK);
  applyTones(null);
  saveSettings();
});
levelEl.addEventListener('input', () => {
  levelOut.textContent = levelEl.value;
  void engine.setSkill(Number(levelEl.value)).catch(() => {});
});

langEl.addEventListener('change', () => {
  setLanguage(langEl.value as Lang);
  applyTranslations();
  updateOnlineUi();
  renderMoves();
  updateStatus();
});
$('panel').addEventListener('change', saveSettings);
$('panel').addEventListener('input', saveSettings);
document.querySelectorAll<HTMLButtonElement>('button[data-v]').forEach((b) =>
  b.addEventListener('click', () => board.setView(b.dataset.v as 'white' | 'black' | 'top' | 'side')),
);

// External links: the webview of the Tauri apps cannot open a browser on its own, so hand them to the system.
async function openExternal(url: string) {
  try {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
  } catch {
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    statusEl.textContent = t('linkCopied');
  }
}
if (isTauri()) {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a[href^="http"]') as HTMLAnchorElement | null;
    if (a) { e.preventDefault(); void openExternal(a.href); }
  });
  // The webview's own "open link" entry would do nothing, so suppress the menu on external links.
  document.addEventListener('contextmenu', (e) => { if ((e.target as Element).closest?.('a[href^="http"]')) e.preventDefault(); });
}

if (!isTauri()) modeEl.querySelector('option[value="fics"]')?.remove(); // raw sockets need the native app
loadSettings();
updateOnlineUi();
$('version').textContent = 'Open Chess 3D v' + __APP_VERSION__;
void engine.setSkill(Number(levelEl.value)).catch(() => {});
// "?demo" plays a short scripted opening; used by `npm run screenshot` for the README images.
async function runDemo() {
  sound.enabled = false;
  modeEl.value = 'local';
  coordsEl.checked = true;
  board.setCoordinates(true);
  newGame();
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (const san of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4']) {
    await sleep(450);
    const m = game.moves({ verbose: true }).find((x) => x.san === san);
    if (m) play(m.from, m.to);
  }
  await sleep(1500); // let the last animation finish
  board.freeze(); // stop continuous rendering so a screenshot can be taken even with software WebGL
  (window as unknown as { __demoDone?: boolean }).__demoDone = true;
}

void initPieces().then(() => {
  newGame();
  if (new URLSearchParams(location.search).has('demo')) void runDemo();
});

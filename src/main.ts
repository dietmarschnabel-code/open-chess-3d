import './style.css';
import { Chess, type Color } from 'chess.js';
import { Board3D } from './board3d';
import { Engine } from './engine';
import { initPieces } from './pieces';
import { sound } from './sound';
import { LANGUAGES, type Lang, t, setLanguage, detectLanguage, applyTranslations, localizeSan } from './i18n';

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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
setMenu(!narrow.matches);
const closeMenuOnPhone = () => { if (narrow.matches) setMenu(false); };

const game = new Chess();
const board = new Board3D($('stage'), onSquare);
const engine = new Engine();
let engineOk = true;
engine.ready.catch((e) => { engineOk = false; console.error(e); statusEl.textContent = t('engineMissing'); });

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
    if (typeof s.lang === 'string' && s.lang in LANGUAGES) lang = s.lang;
  } catch { /* ignore broken or unavailable storage */ }
  langEl.value = lang;
  setLanguage(lang as Lang);
  applyTranslations();
  levelOut.textContent = levelEl.value;
  board.setStyle(styleEl.value as 'wood' | 'marble' | 'flat');
  sound.enabled = soundEl.checked;
  board.setCoordinates(coordsEl.checked);
}
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      mode: modeEl.value, color: colorEl.value, style: styleEl.value, level: levelEl.value, sound: soundEl.checked, coords: coordsEl.checked, lang: langEl.value,
    }));
  } catch { /* ignore */ }
}

let selected: string | null = null;
let thinking = false;
let gameId = 0; // lets us ignore an engine answer that arrives after "New game"
let pending: { from: string; to: string } | null = null;

const vsComputer = () => modeEl.value === 'cpu';
const humanColor = (): Color => colorEl.value as Color;
const isHumanTurn = () => !vsComputer() || game.turn() === humanColor();
const lastMove = () => {
  const h = game.history({ verbose: true });
  return h.length ? h[h.length - 1] : null;
};
const engineToMove = () => vsComputer() && !game.isGameOver() && game.turn() !== humanColor();

function updateStatus() {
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
}

function closePromo() { pending = null; promoEl.hidden = true; }

function newGame() {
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
  const move = game.move({ from, to, promotion });
  selected = null;
  board.applyMove(move);
  board.setLastMove(move);
  sound.play(
    game.isCheckmate() || game.isDraw() ? 'end' : game.inCheck() ? 'check' : /[ce]/.test(move.flags) ? 'capture' : 'move',
  );
  renderMoves();
  updateStatus();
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
  if (thinking || !game.history().length) return;
  closePromo();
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
modeEl.addEventListener('change', newGame);
colorEl.addEventListener('change', newGame);
styleEl.addEventListener('change', () => board.setStyle(styleEl.value as 'wood' | 'marble' | 'flat'));
soundEl.addEventListener('change', () => (sound.enabled = soundEl.checked));
coordsEl.addEventListener('change', () => board.setCoordinates(coordsEl.checked));
levelEl.addEventListener('input', () => {
  levelOut.textContent = levelEl.value;
  void engine.setSkill(Number(levelEl.value)).catch(() => {});
});

langEl.addEventListener('change', () => {
  setLanguage(langEl.value as Lang);
  applyTranslations();
  renderMoves();
  updateStatus();
});
$('panel').addEventListener('change', saveSettings);
$('panel').addEventListener('input', saveSettings);
document.querySelectorAll<HTMLButtonElement>('button[data-v]').forEach((b) =>
  b.addEventListener('click', () => board.setView(b.dataset.v as 'white' | 'black' | 'top' | 'side')),
);

loadSettings();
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

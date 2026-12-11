// Lichess Board API client (https://lichess.org/api#tag/board). Plain HTTPS plus streaming NDJSON, so it works
// in the browser, the desktop apps and Android. Authentication: a personal API token with the "board:play"
// scope (https://lichess.org/account/oauth/token). Lichess forbids engine assistance in these games; this app
// offers none while an online game is running.
import type { IncomingChallenge } from './types';

const API = 'https://lichess.org';
type Json = Record<string, any>;

export type LichessStatus = 'connecting' | 'connected' | 'seeking' | 'failed' | 'loginFailed' | 'tooFast' | 'error' | 'challenged';

export interface LichessGameInfo {
  id: string;
  color: 'w' | 'b';
  white: string;
  black: string;
  rated: boolean;
  initialFen: string; // 'startpos' or a FEN
}

export interface LichessState {
  moves: string[]; // all moves so far, UCI (e.g. "e2e4", "e7e8q")
  wtime: number; // ms
  btime: number;
  status: string; // created, started, mate, resign, outoftime, draw, stalemate, aborted, ...
  winner?: 'white' | 'black';
}

export interface LichessHandlers {
  status: (kind: LichessStatus, info?: string) => void;
  game: (g: LichessGameInfo) => void;
  state: (s: LichessState) => void;
  notice: (kind: 'drawOffered') => void;
  challenge: (c: IncomingChallenge) => void;
  challengeGone: (id: string) => void;
  closed: () => void;
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
  });

async function* ndjson(res: Response): AsyncGenerator<Json> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue; // keep-alive
      try { yield JSON.parse(line) as Json; } catch { /* ignore garbage */ }
    }
  }
}

export class LichessClient {
  me = '';
  private token = '';
  private ctrl = new AbortController();
  private seekCtrl: AbortController | null = null;
  private gameCtrl: AbortController | null = null;
  private gameId = '';
  private myColor: 'w' | 'b' = 'w';
  private moveCount = 0;
  private finished = false;
  private pendingChallenge = '';

  constructor(private h: LichessHandlers) {}

  private get auth() { return { Authorization: `Bearer ${this.token}` }; }

  async connect(token: string) {
    this.token = token.trim();
    this.h.status('connecting');
    try {
      const r = await fetch(`${API}/api/account`, { headers: this.auth, signal: this.ctrl.signal });
      if (r.status === 401) { this.h.status('loginFailed'); this.h.closed(); return; }
      if (!r.ok) throw new Error(String(r.status));
      this.me = String(((await r.json()) as Json).username ?? '');
    } catch {
      if (this.ctrl.signal.aborted) return;
      this.h.status('failed');
      this.h.closed();
      return;
    }
    this.h.status('connected', this.me);
    void this.eventLoop();
  }

  /** Long-lived stream of account events; announces started games (also games that were already running). */
  private async eventLoop() {
    const signal = this.ctrl.signal;
    while (!signal.aborted) {
      try {
        const res = await fetch(`${API}/api/stream/event`, { headers: this.auth, signal });
        if (res.status === 401) { this.h.status('loginFailed'); this.disconnect(); return; }
        if (res.status === 429) { await sleep(60000, signal); continue; } // Lichess asks for a full minute
        if (!res.ok) throw new Error(String(res.status));
        for await (const ev of ndjson(res)) {
          if (ev.type === 'gameStart' && ev.game) this.startGame(ev.game);
          else if (ev.type === 'challenge' && ev.challenge) this.onChallenge(ev.challenge);
          else if ((ev.type === 'challengeCanceled' || ev.type === 'challengeDeclined') && ev.challenge) {
            this.h.challengeGone(String(ev.challenge.id));
          }
        }
      } catch { /* reconnect below */ }
      if (!signal.aborted) await sleep(3000, signal);
    }
  }

  /** The stream also reports challenges we sent ourselves; only challenges from others are shown. */
  private onChallenge(c: Json) {
    const id = String(c.id ?? '');
    const from = c.challenger as Json | undefined;
    if (!id || !from) return;
    if (String(from.id ?? '').toLowerCase() === this.me.toLowerCase()) return;
    if (c.variant?.key && c.variant.key !== 'standard') {
      void this.post(`/api/challenge/${encodeURIComponent(id)}/decline`, new URLSearchParams({ reason: 'standard' }));
      return;
    }
    this.h.challenge({
      id,
      from: String(from.name ?? from.id ?? '?'),
      rating: from.rating ? String(from.rating) : undefined,
      tc: String(c.timeControl?.show ?? c.speed ?? ''),
      rated: !!c.rated,
    });
  }

  accept(id: string) { void this.post(`/api/challenge/${encodeURIComponent(id)}/accept`); }
  decline(id: string) { void this.post(`/api/challenge/${encodeURIComponent(id)}/decline`); }

  private startGame(g: Json) {
    const id = String(g.gameId ?? g.id ?? '');
    if (!id || id === this.gameId) return;
    if (g.variant?.key && g.variant.key !== 'standard') return;
    this.gameId = id;
    this.myColor = g.color === 'black' ? 'b' : 'w';
    this.finished = false;
    this.moveCount = 0;
    this.seekCtrl?.abort();
    void this.gameLoop(id);
  }

  private async gameLoop(id: string) {
    this.gameCtrl?.abort();
    const ctrl = (this.gameCtrl = new AbortController());
    const name = (p?: Json) => String(p?.name ?? p?.username ?? (p?.aiLevel ? `AI ${p.aiLevel}` : '?')) + (p?.rating ? ` (${p.rating})` : '');
    for (let attempt = 0; attempt < 5 && !ctrl.signal.aborted && !this.finished; attempt++) {
      try {
        const res = await fetch(`${API}/api/board/game/stream/${encodeURIComponent(id)}`, { headers: this.auth, signal: ctrl.signal });
        if (!res.ok) { this.h.status('error', await this.errorText(res)); return; }
        for await (const ev of ndjson(res)) {
          if (ev.type === 'gameFull') {
            this.h.game({
              id, color: this.myColor, white: name(ev.white), black: name(ev.black),
              rated: !!ev.rated, initialFen: String(ev.initialFen ?? 'startpos'),
            });
            this.applyState(ev.state ?? {});
          } else if (ev.type === 'gameState') {
            this.applyState(ev);
          }
        }
      } catch { if (ctrl.signal.aborted) return; }
      if (!this.finished) await sleep(2000, ctrl.signal);
    }
  }

  private applyState(s: Json) {
    const moves = typeof s.moves === 'string' && s.moves ? (s.moves as string).split(' ') : [];
    this.moveCount = moves.length;
    const status = String(s.status ?? 'started');
    if (status !== 'created' && status !== 'started') this.finished = true;
    this.h.state({ moves, wtime: Number(s.wtime) || 0, btime: Number(s.btime) || 0, status, winner: s.winner });
    const opponentOffers = this.myColor === 'w' ? s.bdraw : s.wdraw;
    if (opponentOffers && !this.finished) this.h.notice('drawOffered');
  }

  private async errorText(res: Response) {
    if (res.status === 429) return 'rate limited, please wait a minute';
    const j = (await res.json().catch(() => null)) as Json | null;
    return j?.error ? String(j.error) : `HTTP ${res.status}`;
  }

  private async post(path: string, body?: URLSearchParams) {
    try {
      const r = await fetch(`${API}${path}`, { method: 'POST', headers: this.auth, body });
      if (!r.ok) this.h.status('error', await this.errorText(r));
    } catch {
      this.h.status('failed');
    }
  }

  // ---- commands ----
  seek(minutes: number, increment: number, rated: boolean) {
    const mins = Math.min(180, Math.max(1, Math.round(minutes) || 10));
    const inc = Math.min(60, Math.max(0, Math.round(increment) || 0));
    // Board API: only rapid and slower (estimated duration = time + 40 x increment >= 8 minutes).
    if (mins * 60 + inc * 40 < 480) { this.h.status('tooFast'); return; }
    this.seekCtrl?.abort();
    const ctrl = (this.seekCtrl = new AbortController());
    this.h.status('seeking');
    void (async () => {
      try {
        const body = new URLSearchParams({ rated: String(rated), time: String(mins), increment: String(inc), variant: 'standard', color: 'random' });
        const r = await fetch(`${API}/api/board/seek`, { method: 'POST', headers: this.auth, body, signal: ctrl.signal });
        if (!r.ok) { this.h.status('error', await this.errorText(r)); return; }
        for await (const _ of ndjson(r)) { /* the stream stays open until an opponent is found */ }
      } catch { /* aborted */ }
    })();
  }

  /** Name suggestions for the opponent field (public endpoint, no token needed). */
  static async autocomplete(term: string): Promise<string[]> {
    if (term.length < 3) return [];
    try {
      const r = await fetch(`${API}/api/player/autocomplete?term=${encodeURIComponent(term)}`);
      if (!r.ok) return [];
      const j: unknown = await r.json();
      return Array.isArray(j) ? j.filter((x): x is string => typeof x === 'string').slice(0, 10) : [];
    } catch {
      return [];
    }
  }

  /** Challenges one specific player (needs the "challenge:write" scope). Any time control is allowed here. */
  challenge(name: string, minutes: number, increment: number, rated: boolean) {
    const user = name.trim();
    if (!/^[A-Za-z0-9_-]{2,30}$/.test(user)) { this.h.status('error', 'invalid username'); return; }
    const mins = Math.min(180, Math.max(1, Math.round(minutes) || 10));
    const inc = Math.min(60, Math.max(0, Math.round(increment) || 0));
    void (async () => {
      try {
        const body = new URLSearchParams({
          rated: String(rated), 'clock.limit': String(mins * 60), 'clock.increment': String(inc), color: 'random', variant: 'standard',
        });
        const r = await fetch(`${API}/api/challenge/${encodeURIComponent(user)}`, { method: 'POST', headers: this.auth, body, signal: this.ctrl.signal });
        if (!r.ok) { this.h.status('error', await this.errorText(r)); return; }
        const j = (await r.json().catch(() => null)) as Json | null;
        this.pendingChallenge = String(j?.challenge?.id ?? j?.id ?? '');
        this.h.status('challenged', user);
      } catch {
        if (!this.ctrl.signal.aborted) this.h.status('failed');
      }
    })();
  }

  sendMove(uci: string) {
    if (this.gameId) void this.post(`/api/board/game/${encodeURIComponent(this.gameId)}/move/${uci}`);
  }
  resign() {
    if (this.gameId) void this.post(`/api/board/game/${encodeURIComponent(this.gameId)}/${this.moveCount < 2 ? 'abort' : 'resign'}`);
  }
  /** Offers a draw, or accepts the opponent's offer. */
  draw() {
    if (this.gameId) void this.post(`/api/board/game/${encodeURIComponent(this.gameId)}/draw/yes`);
  }

  disconnect() {
    if (this.pendingChallenge) {
      // best effort: withdraw an unanswered challenge
      void fetch(`${API}/api/challenge/${encodeURIComponent(this.pendingChallenge)}/cancel`, { method: 'POST', headers: this.auth, keepalive: true }).catch(() => {});
      this.pendingChallenge = '';
    }
    this.ctrl.abort();
    this.seekCtrl?.abort();
    this.gameCtrl?.abort();
    this.h.closed();
  }
}

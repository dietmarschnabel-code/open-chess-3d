// FICS (freechess.org) client. FICS speaks telnet over raw TCP, which browsers cannot open, so this only
// works inside the Tauri apps (desktop and Android): src-tauri/src/lib.rs provides the socket and this file
// implements the protocol (login, "style 12" boards, seeks, moves).
import type { IncomingChallenge } from './types';

export const isTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export interface Style12 {
  placement: string; // FEN piece placement
  fen: string;
  side: 'w' | 'b'; // side to move
  relation: number; // 1 = I play and it is my move, -1 = I play and it is the opponent's move
  gameNo: number;
  white: string;
  black: string;
  whiteTime: number; // seconds
  blackTime: number;
}

export function parseStyle12(line: string): Style12 | null {
  const f = line.trim().split(/\s+/);
  if (f[0] !== '<12>' || f.length < 27) return null;
  const rows = f.slice(1, 9);
  if (rows.some((r) => r.length !== 8)) return null;
  const placement = rows.map((r) => r.replace(/-+/g, (m) => String(m.length))).join('/');
  const side = f[9] === 'W' ? 'w' : 'b';
  const castling = (f[11] === '1' ? 'K' : '') + (f[12] === '1' ? 'Q' : '') + (f[13] === '1' ? 'k' : '') + (f[14] === '1' ? 'q' : '') || '-';
  return {
    placement,
    fen: `${placement} ${side} ${castling} - 0 ${Math.max(1, Number(f[26]) || 1)}`,
    side,
    relation: Number(f[19]),
    gameNo: Number(f[16]),
    white: f[17],
    black: f[18],
    whiteTime: Number(f[24]),
    blackTime: Number(f[25]),
  };
}

export type FicsStatus = 'connecting' | 'connected' | 'seeking' | 'closed' | 'failed' | 'loginFailed' | 'challenged';

export interface FicsHandlers {
  status: (kind: FicsStatus, name?: string) => void;
  position: (s: Style12) => void;
  gameStart: (white: string, black: string) => void;
  gameEnd: (text: string, result: string) => void;
  notice: (text: string) => void;
  challenge: (c: IncomingChallenge) => void;
  challengeGone: (id: string) => void;
  closed: () => void;
}

export class FicsClient {
  name = '';
  private buf = '';
  private ready = false;
  private user = '';
  private pass = '';
  private unlisten: Array<() => void> = [];
  private core!: typeof import('@tauri-apps/api/core');

  /** Last server lines, for debugging: type window.__ficsLog in the developer console. */
  private log: string[] = [];

  constructor(private h: FicsHandlers) {
    (globalThis as Record<string, unknown>).__ficsLog = this.log;
  }

  async connect(user: string, pass: string) {
    this.user = user.trim();
    this.pass = pass;
    this.buf = '';
    this.ready = false;
    this.name = '';
    this.core = await import('@tauri-apps/api/core');
    const ev = await import('@tauri-apps/api/event');
    this.unlisten.push(await ev.listen<string>('fics-data', (e) => this.onData(e.payload)));
    this.unlisten.push(
      await ev.listen('fics-closed', () => {
        if (this.ready) this.h.status('closed');
        this.cleanup();
        this.h.closed();
      }),
    );
    this.h.status('connecting');
    try {
      await this.core.invoke('fics_connect', { host: 'freechess.org', port: 5000 });
    } catch {
      this.cleanup();
      this.h.status('failed');
      this.h.closed();
    }
  }

  private cleanup() {
    this.unlisten.forEach((u) => u());
    this.unlisten = [];
  }

  private send(line: string) {
    void this.core.invoke('fics_send', { line }).catch(() => {});
  }

  // ---- incoming data ----
  private onData(chunk: string) {
    this.buf += chunk;
    const parts = this.buf.split('\n');
    this.buf = parts.pop() ?? ''; // incomplete tail: may be a prompt
    for (const raw of parts) this.line(raw.replace(/^(fics% )+/, '').trim());
    this.prompt();
  }

  private prompt() {
    const tail = this.buf;
    if (/login: $/.test(tail)) {
      this.buf = '';
      this.send(this.user || 'guest');
    } else if (/password: $/.test(tail)) {
      this.buf = '';
      this.send(this.pass);
    } else if (/Press return to enter the server as "[^"]*":\s*$/.test(tail)) {
      this.buf = '';
      this.send('');
    } else if (/fics% $/.test(tail)) {
      this.buf = '';
      this.onReady();
    }
  }

  private onReady() {
    if (this.ready) return;
    this.ready = true;
    for (const c of ['set style 12', 'set shout 0', 'set cshout 0', 'set seek 0', 'set gin 0', 'set pin 0', 'set interface Open Chess 3D']) {
      this.send(c);
    }
    this.h.status('connected', this.name || this.user || 'guest');
  }

  private line(l: string) {
    if (!l) return;
    this.log.push(l);
    if (this.log.length > 300) this.log.shift();
    let m: RegExpMatchArray | null;
    if ((m = l.match(/Starting FICS session as (\w+)/))) { this.name = m[1]; return; }
    if (/Invalid password/i.test(l)) { this.h.status('loginFailed'); this.disconnect(); return; }
    if (l.startsWith('<12>')) {
      const s = parseStyle12(l);
      if (s && Math.abs(s.relation) === 1) this.h.position(s);
      return;
    }
    // "Challenge: Alice (1500) Bob (1600) rated blitz 5 0." (first name = challenger, second = challenged)
    if ((m = l.match(/^Challenge: (\S+) \(([^)]*)\) (\S+) \(([^)]*)\) (rated|unrated) \S+ (\d+) (\d+)/))) {
      if (m[1].toLowerCase() !== this.name.toLowerCase()) {
        this.h.challenge({ id: m[1], from: m[1], rating: /\d/.test(m[2]) ? m[2] : undefined, tc: `${m[6]}+${m[7]}`, rated: m[5] === 'rated' });
      }
      return;
    }
    if ((m = l.match(/^(\S+) (?:withdraws|declines|rejects)/))) this.h.challengeGone(m[1]);
    if ((m = l.match(/^\{Game \d+ \((\S+) vs\. (\S+)\) Creating/))) { this.h.gameStart(m[1], m[2]); return; }
    if ((m = l.match(/^\{Game \d+ \(.*?\) (.*)\} (1-0|0-1|1\/2-1\/2|\*)/))) { this.h.gameEnd(`${m[1]}. ${m[2]}`, m[2]); return; }
    if (/offers you a draw|requests to abort|declines|rejects|Illegal move|not your move|Command not found|Ambiguous move|You are not playing|not a valid/i.test(l)) this.h.notice(l);
  }

  // ---- commands ----
  seek(minutes: number, increment: number, rated: boolean) {
    const mins = Math.min(180, Math.max(1, Math.round(minutes) || 10));
    const inc = Math.min(60, Math.max(0, Math.round(increment) || 0));
    this.send(`seek ${mins} ${inc} ${rated && this.user ? 'r' : 'u'}`); // guests can only play unrated games
    this.h.status('seeking');
  }
  /** Challenges a specific player; they have to answer with "accept". */
  challenge(name: string, minutes: number, increment: number, rated: boolean) {
    const user = name.trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,16}$/.test(user)) return;
    const mins = Math.min(180, Math.max(1, Math.round(minutes) || 10));
    const inc = Math.min(60, Math.max(0, Math.round(increment) || 0));
    this.send(`match ${user} ${mins} ${inc} ${rated && this.user ? 'r' : 'u'}`);
    this.h.status('challenged', user);
  }
  accept(id: string) { this.send(`accept ${id}`); }
  decline(id: string) { this.send(`decline ${id}`); }
  // FICS has no "move" command: a move is entered by simply typing it (e.g. "e7e5", "Nf3", "O-O", "e8=Q").
  sendMove(san: string) { this.send(san); }
  resign() { this.send('resign'); }
  draw() { this.send('draw'); }

  disconnect() {
    this.send('quit');
    void this.core.invoke('fics_disconnect').catch(() => {});
    this.cleanup();
    this.h.closed();
  }
}

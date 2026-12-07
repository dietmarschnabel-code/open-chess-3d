// Thin UCI wrapper around a Stockfish WASM Web Worker.
const BASE = import.meta.env.BASE_URL;
type Waiter = { token: string; resolve: (line: string) => void };

export class Engine {
  private worker!: Worker;
  private waiters: Waiter[] = [];
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.init();
  }

  private async init(): Promise<void> {
    const res = await fetch(`${BASE}engine/engine.json`);
    if (!res.ok) throw new Error('Engine files not found. Run "npm install" again.');
    const { file } = (await res.json()) as { file: string };
    this.worker = new Worker(`${BASE}engine/${file}`);
    this.worker.onmessage = (e) => this.onLine(String(e.data));
    await this.send('uci', 'uciok');
    await this.send('isready', 'readyok');
  }

  private onLine(line: string) {
    const i = this.waiters.findIndex((w) => line.startsWith(w.token));
    if (i >= 0) this.waiters.splice(i, 1)[0].resolve(line);
  }

  private send(cmd: string, waitFor: string): Promise<string> {
    return new Promise((resolve) => {
      this.waiters.push({ token: waitFor, resolve });
      this.worker.postMessage(cmd);
    });
  }

  /** 0 (weakest) .. 20 (full strength) */
  async setSkill(level: number) {
    await this.ready;
    this.worker.postMessage(`setoption name Skill Level value ${level}`);
  }

  /** Returns the best move in UCI notation, e.g. "e2e4" or "e7e8q". */
  async bestMove(fen: string, movetime = 700): Promise<string> {
    await this.ready;
    this.worker.postMessage(`position fen ${fen}`);
    const line = await this.send(`go movetime ${movetime}`, 'bestmove');
    return line.split(' ')[1];
  }
}

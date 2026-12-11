// End-of-game overlay: fireworks for a win, softly falling chess pieces for a loss, plus a banner with a
// "play again" button. Pure canvas 2D, no assets. Skipped animations if the system asks for reduced motion.
export interface OutcomeOptions {
  kind: 'win' | 'lose' | 'draw';
  title: string;
  subtitle: string;
  action: string;
  closeLabel: string;
  onAction: () => void;
}

let overlay: HTMLElement | null = null;
let raf = 0;

export function clearOutcome() {
  cancelAnimationFrame(raf);
  overlay?.remove();
  overlay = null;
}

export function showOutcome(o: OutcomeOptions) {
  clearOutcome();
  const el = document.createElement('div');
  el.className = `outcome ${o.kind}`;
  const canvas = document.createElement('canvas');
  canvas.className = 'fx';
  const card = document.createElement('div');
  card.className = 'outcome-card';
  card.setAttribute('role', 'status');
  const h = document.createElement('h2');
  h.textContent = o.title;
  const p = document.createElement('p');
  p.textContent = o.subtitle;
  const go = document.createElement('button');
  go.textContent = o.action;
  if (o.kind === 'lose') go.classList.add('pulse'); // gently invites a rematch
  go.addEventListener('click', o.onAction);
  const x = document.createElement('button');
  x.className = 'close';
  x.textContent = '×';
  x.setAttribute('aria-label', o.closeLabel);
  x.addEventListener('click', () => clearOutcome());
  card.append(x, h, p, go);
  el.append(canvas, card);
  document.body.append(el);
  overlay = el;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || o.kind === 'draw') {
    canvas.remove();
    return;
  }
  if (o.kind === 'win') fireworks(canvas);
  else fallingPieces(canvas);
}

function setup(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function fireworks(canvas: HTMLCanvasElement) {
  const { ctx, w, h } = setup(canvas);
  const sparks: { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number }[] = [];
  const rockets: { x: number; y: number; vx: number; ty: number; hue: number }[] = [];
  const start = performance.now();
  let last = start, nextLaunch = start;

  const explode = (x: number, y: number, hue: number) => {
    const n = 55 + Math.floor(Math.random() * 40);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 220, life = 1.1 + Math.random() * 0.9;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, hue: hue + Math.random() * 30 });
    }
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;
    // fade the previous frame to leave short trails (the canvas stays transparent)
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    if (t < 5 && now >= nextLaunch) {
      rockets.push({ x: w * (0.15 + Math.random() * 0.7), y: h, vx: (Math.random() - 0.5) * 50, ty: h * (0.15 + Math.random() * 0.35), hue: Math.random() * 360 });
      nextLaunch = now + 250 + Math.random() * 350;
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y -= 620 * dt;
      r.x += r.vx * dt;
      ctx.fillStyle = `hsl(${r.hue},100%,80%)`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (r.y <= r.ty) { explode(r.x, r.y, r.hue); rockets.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.vy += 160 * dt; // gravity
      s.vx *= 0.99;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = `hsla(${s.hue},100%,62%,${s.life / s.max})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t > 5 && sparks.length === 0 && rockets.length === 0) { ctx.clearRect(0, 0, w, h); return; }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

function fallingPieces(canvas: HTMLCanvasElement) {
  const { ctx, w, h } = setup(canvas);
  const glyphs = ['♙', '♘', '♗', '♖', '♕', '♔', '♟', '♞', '♝', '♜', '♛', '♚'];
  const items = Array.from({ length: Math.max(14, Math.round(w / 45)) }, () => ({
    x: Math.random() * w, y: -Math.random() * h, vy: 35 + Math.random() * 55, sway: 20 + Math.random() * 30,
    ph: Math.random() * 6.28, size: 22 + Math.random() * 26, rot: (Math.random() - 0.5) * 0.6,
    g: glyphs[Math.floor(Math.random() * glyphs.length)], c: Math.random() < 0.5 ? '#c9a24e' : '#ece6d8',
  }));
  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    const fade = t > 7 ? Math.max(0, 1 - (t - 7) / 2) : Math.min(1, t / 0.8);
    for (const it of items) {
      it.y += it.vy * dt;
      ctx.save();
      ctx.translate(it.x + Math.sin(t * 0.9 + it.ph) * it.sway, it.y);
      ctx.rotate(it.rot + Math.sin(t * 0.7 + it.ph) * 0.35);
      ctx.globalAlpha = 0.5 * fade;
      ctx.fillStyle = it.c;
      ctx.font = `${it.size}px serif`;
      ctx.fillText(it.g, 0, 0);
      ctx.restore();
    }
    if (t >= 9) { ctx.clearRect(0, 0, w, h); return; }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

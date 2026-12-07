// Synthesised sounds (Web Audio), so no audio files are needed.
let ctx: AudioContext | null = null;
const ac = () => {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

function thump(freq: number, vol: number, at = 0) {
  const a = ac(), t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq / 2, t + 0.08);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + 0.15);
}

function click(vol: number, at = 0) {
  const a = ac(), t = a.currentTime + at, len = Math.floor(a.sampleRate * 0.04);
  const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1800; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination);
  s.start(t);
}

export const sound = {
  enabled: true,
  play(kind: 'move' | 'capture' | 'check' | 'end') {
    if (!this.enabled) return;
    if (kind === 'move') { click(0.5); thump(180, 0.35); }
    if (kind === 'capture') { click(0.9); thump(140, 0.6); click(0.6, 0.07); }
    if (kind === 'check') { click(0.5); thump(180, 0.3); thump(880, 0.15, 0.1); }
    if (kind === 'end') { thump(392, 0.3); thump(330, 0.3, 0.15); thump(262, 0.35, 0.3); }
  },
};

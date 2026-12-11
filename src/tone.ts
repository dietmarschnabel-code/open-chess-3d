// Piece colours are described by one "tone" value from 0 (white) to 100 (black) along a fixed path
// (white -> pale yellow -> ivory -> gold -> brown -> near black). Because lightness only ever decreases
// along the path, a white tone that is lower than the black tone always means "white is lighter".
export const DEFAULT_WHITE = 25;
export const DEFAULT_BLACK = 96;
export const MIN_GAP = 10; // black must stay at least this far "darker" than white

type RGB = [number, number, number];
const STOPS: [number, RGB][] = [
  [0, [255, 255, 255]],
  [20, [251, 241, 199]],
  [40, [240, 217, 138]],
  [55, [201, 164, 90]],
  [70, [138, 106, 59]],
  [85, [74, 58, 42]],
  [100, [26, 26, 30]],
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));

export function toneRgb(tone: number): RGB {
  const t = clamp(tone, 0, 100);
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    if (t <= t1) {
      const [t0, c0] = STOPS[i - 1];
      const f = (t - t0) / (t1 - t0);
      return [0, 1, 2].map((k) => Math.round(c0[k] + (c1[k] - c0[k]) * f)) as RGB;
    }
  }
  return STOPS[STOPS.length - 1][1];
}

export const cssColor = (tone: number) => `rgb(${toneRgb(tone).join(', ')})`;

/** Keeps black darker than white. `moved` is the slider the user just changed (the other one gives way). */
export function constrain(white: number, black: number, moved: 'w' | 'b' | null): [number, number] {
  let w = clamp(white, 0, 100 - MIN_GAP);
  let b = clamp(black, MIN_GAP, 100);
  if (b < w + MIN_GAP) {
    if (moved === 'b') w = b - MIN_GAP;
    else b = w + MIN_GAP;
  }
  return [w, b];
}

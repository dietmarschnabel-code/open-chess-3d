import * as THREE from 'three';

// Small deterministic random generator so every variant is reproducible.
function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

/** Procedural square texture (no image files). */
export function makeBoardTexture(kind: 'wood' | 'marble', light: boolean, seed: number): THREE.CanvasTexture {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  const r = rng(seed + (light ? 11 : 97));

  g.fillStyle = kind === 'wood' ? (light ? '#d5b37a' : '#7b4f2c') : light ? '#e3dfd5' : '#4d5a57';
  g.fillRect(0, 0, N, N);

  if (kind === 'wood') {
    for (let i = 0; i < 45; i++) {
      const y = r() * N, amp = r() * 5;
      g.strokeStyle = `rgba(60,30,10,${0.04 + r() * 0.09})`;
      g.lineWidth = 1 + r() * 3;
      g.beginPath();
      for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * amp);
      g.stroke();
    }
  } else {
    for (let i = 0; i < 7; i++) {
      let x = r() * N, y = 0;
      g.strokeStyle = light ? `rgba(70,70,80,${0.12 + r() * 0.2})` : `rgba(230,230,230,${0.1 + r() * 0.18})`;
      g.lineWidth = 0.5 + r() * 1.8;
      g.beginPath();
      g.moveTo(x, y);
      while (y < N) { x += (r() - 0.5) * 40; y += 12 + r() * 18; g.lineTo(x, y); }
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

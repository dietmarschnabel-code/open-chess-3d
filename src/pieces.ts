import * as THREE from 'three';
import type { Color, PieceSymbol } from 'chess.js';
import { toneRgb, DEFAULT_WHITE, DEFAULT_BLACK } from './tone';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Lathe profiles: [radius, height] pairs, bottom to top (Staunton-inspired, procedural).
const PROFILES: Record<string, [number, number][]> = {
  p: [[0,0],[.34,0],[.36,.05],[.28,.13],[.15,.22],[.12,.4],[.2,.46],[.14,.52],[.18,.6],[.17,.72],[.1,.8],[0,.82]],
  r: [[0,0],[.38,0],[.4,.06],[.32,.14],[.2,.25],[.18,.6],[.28,.72],[.3,.78],[.3,.95],[.2,.95],[.2,.88],[0,.88]],
  b: [[0,0],[.38,0],[.4,.06],[.3,.14],[.17,.3],[.13,.6],[.22,.68],[.2,.8],[.13,.95],[.15,1.05],[.08,1.18],[0,1.2]],
  q: [[0,0],[.4,0],[.42,.06],[.32,.15],[.18,.35],[.14,.8],[.3,1.0],[.34,1.15],[.2,1.12],[.16,1.18],[0,1.2]],
  k: [[0,0],[.4,0],[.42,.06],[.32,.15],[.18,.35],[.14,.85],[.3,1.05],[.32,1.2],[.14,1.22],[0,1.24]],
  n: [[0,0],[.38,0],[.4,.06],[.3,.14],[.24,.25],[0,.27]],
};

function toneColor(tone: number) {
  const [r, g, b] = toneRgb(tone);
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

/** Live update: all pieces share one material per side, so no rebuild is needed. */
export function setPieceColors(whiteTone: number, blackTone: number) {
  material('w').color.copy(toneColor(whiteTone));
  material('b').color.copy(toneColor(blackTone));
}

const materials = new Map<Color, THREE.MeshPhysicalMaterial>();
function material(color: Color) {
  let m = materials.get(color);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color: toneColor(color === 'w' ? DEFAULT_WHITE : DEFAULT_BLACK),
      roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25,
    });
    materials.set(color, m);
  }
  return m;
}

function proceduralPiece(type: PieceSymbol, color: Color): THREE.Group {
  const mat = material(color);
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  const lathe = new THREE.LatheGeometry(PROFILES[type].map(([r, y]) => new THREE.Vector2(r, y)), 48);
  add(lathe);

  if (type === 'b') add(new THREE.SphereGeometry(0.07, 16, 12), 0, 1.25, 0);
  if (type === 'q') add(new THREE.SphereGeometry(0.1, 16, 12), 0, 1.3, 0);
  if (type === 'k') {
    add(new THREE.BoxGeometry(0.08, 0.34, 0.08), 0, 1.42, 0);
    add(new THREE.BoxGeometry(0.24, 0.08, 0.08), 0, 1.45, 0);
  }
  if (type === 'n') {
    const neck = add(new THREE.BoxGeometry(0.26, 0.62, 0.34), 0, 0.58, 0);
    neck.rotation.x = -0.25;
    const snout = add(new THREE.BoxGeometry(0.24, 0.22, 0.4), 0, 0.88, -0.2);
    snout.rotation.x = 0.3;
    add(new THREE.ConeGeometry(0.06, 0.16, 8), -0.07, 1.0, 0.06);
    add(new THREE.ConeGeometry(0.06, 0.16, 8), 0.07, 1.0, 0.06);
  }

  if (color === 'b') g.rotation.y = Math.PI; // black knights face the opponent
  return g;
}

// ---- Optional glTF piece set --------------------------------------------
// Put one file at public/models/pieces.glb containing objects named pawn, rook,
// knight, bishop, queen, king (any case, one set). It is recoloured for both sides.
const MODEL_URL = `${import.meta.env.BASE_URL}models/pieces.glb`;
const templates = new Map<string, THREE.Object3D>();
const HEIGHTS: Record<string, number> = { p: 0.85, r: 0.95, n: 1.1, b: 1.2, q: 1.35, k: 1.5 };
const NAMES: Record<string, string> = { pawn: 'p', rook: 'r', knight: 'n', bishop: 'b', queen: 'q', king: 'k' };
const KNIGHT_YAW = 0; // adjust if the knight in your model faces the wrong way

export async function initPieces() {
  try {
    const head = await fetch(MODEL_URL, { method: 'HEAD' });
    if (!head.ok || head.headers.get('content-type')?.includes('text/html')) return; // no model supplied
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
    gltf.scene.traverse((obj) => {
      const key = Object.keys(NAMES).find((n) => obj.name.toLowerCase().includes(n));
      if (!key || templates.has(NAMES[key])) return;
      const letter = NAMES[key];
      const wrap = new THREE.Group();
      const c = obj.clone();
      c.position.set(0, 0, 0);
      wrap.add(c);
      const box = new THREE.Box3().setFromObject(wrap);
      const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const k = HEIGHTS[letter] / size.y;
      c.scale.multiplyScalar(k);
      c.position.set(-ctr.x * k, -box.min.y * k, -ctr.z * k);
      templates.set(letter, wrap);
    });
  } catch (e) {
    console.warn('glTF pieces not loaded, using built-in pieces:', e);
  }
}

export function createPiece(type: PieceSymbol, color: Color): THREE.Group {
  const t = templates.get(type);
  if (!t) return proceduralPiece(type, color);
  const g = new THREE.Group();
  const o = t.clone();
  const mat = material(color);
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) { (m as THREE.Mesh).material = mat; m.castShadow = true; }
  });
  if (type === 'n') o.rotation.y = KNIGHT_YAW;
  g.add(o);
  if (color === 'b') g.rotation.y = Math.PI;
  return g;
}

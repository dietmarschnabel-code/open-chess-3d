import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Chess, type Move, type Color, type PieceSymbol } from 'chess.js';
import { createPiece } from './pieces';
import { makeBoardTexture } from './textures';

type Tween = { obj: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t: number; done?: () => void };

export function squarePos(sq: string): THREE.Vector3 {
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]);
  return new THREE.Vector3(file - 3.5, 0, 4.5 - rank);
}

export class Board3D {
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  private renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: new URLSearchParams(location.search).has('demo'), // keeps the last frame for screenshots
  });
  private controls: OrbitControls;
  private squares = new Map<string, THREE.Mesh>();
  private pieces = new Map<string, THREE.Object3D>();
  private markers: THREE.Object3D[] = [];
  private tweens: Tween[] = [];
  private coordGroup = new THREE.Group();
  private fades: { obj: THREE.Object3D; t: number; delay: number }[] = [];
  private camTween: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();

  constructor(private container: HTMLElement, private onSquare: (sq: string) => void) {
    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(r.domElement);

    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.background = new THREE.Color(0x1b1d22);

    const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
    sun.position.set(-6, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
    this.scene.add(sun);

    this.buildBoard();
    this.setStyle('wood');
    this.buildCoords();
    this.setSide('w');
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 22;
    this.controls.maxPolarAngle = Math.PI * 0.46;

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.bindClicks();
    r.setAnimationLoop(() => this.frame());
  }

  setSide(color: Color) {
    this.camTween = null;
    const z = color === 'w' ? 10.5 : -10.5;
    this.camera.position.set(0, 9, z);
    this.camera.lookAt(0, 0, 0);
    this.controls?.update();
  }

  private buildBoard() {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 0.4, 9.4),
      new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.5 }),
    );
    frame.position.y = -0.25;
    frame.receiveShadow = true;
    this.scene.add(frame);

    for (let f = 0; f < 8; f++) {
      for (let rk = 1; rk <= 8; rk++) {
        const sq = 'abcdefgh'[f] + rk;
        const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), new THREE.MeshStandardMaterial());
        m.position.copy(squarePos(sq)).setY(-0.05);
        m.receiveShadow = true;
        m.userData.square = sq;
        this.scene.add(m);
        this.squares.set(sq, m);
      }
    }
  }

  setStyle(style: 'wood' | 'marble' | 'flat') {
    const make = (light: boolean) =>
      Array.from({ length: 4 }, (_, i) =>
        new THREE.MeshStandardMaterial({
          color: style === 'flat' ? (light ? 0xe6d5ae : 0x7a5230) : 0xffffff,
          map: style === 'flat' ? null : makeBoardTexture(style, light, i),
          roughness: style === 'marble' ? 0.25 : 0.5,
        }),
      );
    const L = make(true), D = make(false);
    let n = 0;
    for (const [sq, mesh] of this.squares) {
      const isLight = (sq.charCodeAt(0) - 97 + Number(sq[1])) % 2 === 1;
      mesh.material = (isLight ? L : D)[n++ % 4];
    }
  }

  setView(view: 'white' | 'black' | 'top' | 'side') {
    const pos = { white: [0, 9, 10.5], black: [0, 9, -10.5], top: [0, 16, 2.5], side: [12, 4.5, 0] }[view];
    this.controls.target.set(0, 0, 0);
    this.camTween = { from: this.camera.position.clone(), to: new THREE.Vector3().fromArray(pos), t: 0 };
  }

  /** A-H and 1-8 labels on all four edges as billboards, so they read correctly from either side. */
  private buildCoords() {
    const label = (text: string) => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d')!;
      g.fillStyle = '#e6d5ae';
      g.font = 'bold 88px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 64, 70);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.SpriteMaterial({ map: tex, transparent: true });
    };
    const put = (mat: THREE.SpriteMaterial, x: number, z: number) => {
      const sp = new THREE.Sprite(mat);
      sp.scale.set(0.42, 0.42, 1);
      sp.position.set(x, 0.08, z);
      this.coordGroup.add(sp);
    };
    for (let i = 0; i < 8; i++) {
      const file = label('ABCDEFGH'[i]), rank = label(String(i + 1));
      for (const edge of [4.4, -4.4]) {
        put(file, i - 3.5, edge);
        put(rank, edge, 3.5 - i);
      }
    }
    this.coordGroup.visible = false;
    this.scene.add(this.coordGroup);
  }

  setCoordinates(show: boolean) {
    this.coordGroup.visible = show;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // In portrait, widen the vertical field of view so the full board width stays visible.
    const base = (40 * Math.PI) / 180, minAspect = 1.15;
    this.camera.fov = this.camera.aspect < minAspect
      ? THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(base / 2) * minAspect) / this.camera.aspect))
      : 40;
    this.camera.updateProjectionMatrix();
  }

  private bindClicks() {
    const el = this.renderer.domElement;
    let down = { x: 0, y: 0 };
    el.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    el.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; // was an orbit drag
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects([...this.pieces.values(), ...this.squares.values()], true);
      for (const hit of hits) {
        let o: THREE.Object3D | null = hit.object;
        while (o && !o.userData.square) o = o.parent;
        if (o) { this.onSquare(o.userData.square); return; }
      }
    });
  }

  // ---- Pieces ------------------------------------------------------------

  private addPiece(type: PieceSymbol, color: Color, sq: string) {
    const o = createPiece(type, color);
    o.position.copy(squarePos(sq));
    o.userData.square = sq;
    this.scene.add(o);
    this.pieces.set(sq, o);
  }

  private removePiece(sq: string) {
    const o = this.pieces.get(sq);
    if (o) { this.scene.remove(o); this.pieces.delete(sq); }
  }

  setPosition(fen: string) {
    this.tweens = [];
    this.fades.forEach((f) => this.scene.remove(f.obj));
    this.fades = [];
    [...this.pieces.keys()].forEach((sq) => this.removePiece(sq));
    new Chess(fen).board().forEach((row, r) =>
      row.forEach((cell, f) => {
        if (cell) this.addPiece(cell.type, cell.color, 'abcdefgh'[f] + (8 - r));
      }),
    );
    this.highlight(null, []);
  }

  /** Captured pieces shrink, spin and sink shortly after the capturing piece arrives. */
  private captureOut(sq: string) {
    const obj = this.pieces.get(sq);
    if (!obj) return;
    this.pieces.delete(sq);
    this.fades.push({ obj, t: 0, delay: 0.25 });
  }

  private slide(from: string, to: string, done?: () => void) {
    const obj = this.pieces.get(from);
    if (!obj) return;
    this.pieces.delete(from);
    this.pieces.set(to, obj);
    obj.userData.square = to;
    this.tweens.push({ obj, from: obj.position.clone(), to: squarePos(to), t: 0, done });
  }

  applyMove(m: Move) {
    if (m.flags.includes('e')) this.captureOut(m.to[0] + m.from[1]); // en passant
    else if (m.flags.includes('c')) this.captureOut(m.to);
    if (m.flags.includes('k')) this.slide('h' + m.from[1], 'f' + m.from[1]);
    if (m.flags.includes('q')) this.slide('a' + m.from[1], 'd' + m.from[1]);
    this.slide(m.from, m.to, () => {
      if (m.promotion) { this.removePiece(m.to); this.addPiece(m.promotion, m.color, m.to); }
    });
    this.highlight(null, []);
  }

  private lastMarkers: THREE.Object3D[] = [];

  setLastMove(m: { from: string; to: string } | null) {
    this.lastMarkers.forEach((o) => this.scene.remove(o));
    this.lastMarkers = [];
    if (!m) return;
    for (const sq of [m.from, m.to]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xf2c94c, transparent: true, opacity: 0.35 }));
      p.rotation.x = -Math.PI / 2;
      p.position.copy(squarePos(sq)).setY(0.01);
      this.scene.add(p);
      this.lastMarkers.push(p);
    }
  }

  // ---- Highlights --------------------------------------------------------

  highlight(selected: string | null, targets: string[]) {
    this.markers.forEach((o) => this.scene.remove(o));
    this.markers = [];
    const mat = new THREE.MeshBasicMaterial({ color: 0x6fcf97, transparent: true, opacity: 0.65 });
    const ring = (sq: string, inner: number, outer: number) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 32), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.copy(squarePos(sq)).setY(0.02);
      this.scene.add(m);
      this.markers.push(m);
    };
    if (selected) ring(selected, 0.3, 0.46);
    for (const sq of targets) {
      if (this.pieces.has(sq)) ring(sq, 0.38, 0.48);
      else {
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), mat);
        dot.rotation.x = -Math.PI / 2;
        dot.position.copy(squarePos(sq)).setY(0.02);
        this.scene.add(dot);
        this.markers.push(dot);
      }
    }
  }

  /** Renders one last frame and stops the render loop (used for screenshots). */
  freeze() {
    this.frame();
    this.renderer.setAnimationLoop(null);
  }

  // ---- Render loop -------------------------------------------------------

  private frame() {
    const dt = this.clock.getDelta();
    this.tweens = this.tweens.filter((tw) => {
      tw.t = Math.min(1, tw.t + dt / 0.35);
      const e = tw.t * tw.t * (3 - 2 * tw.t);
      tw.obj.position.lerpVectors(tw.from, tw.to, e);
      tw.obj.position.y = Math.sin(Math.PI * tw.t) * 0.5;
      if (tw.t >= 1) { tw.obj.position.y = 0; tw.done?.(); return false; }
      return true;
    });
    this.fades = this.fades.filter((f) => {
      if (f.delay > 0) { f.delay -= dt; return true; }
      f.t = Math.min(1, f.t + dt / 0.4);
      f.obj.scale.setScalar(1 - f.t * f.t);
      f.obj.rotation.y += dt * 8;
      f.obj.position.y = -f.t * 0.3;
      if (f.t >= 1) { this.scene.remove(f.obj); return false; }
      return true;
    });
    if (this.camTween) {
      const c = this.camTween;
      c.t = Math.min(1, c.t + dt / 0.8);
      this.camera.position.lerpVectors(c.from, c.to, c.t * c.t * (3 - 2 * c.t));
      if (c.t >= 1) this.camTween = null;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

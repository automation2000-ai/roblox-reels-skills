// One place, revisited (roblox-in-this-town: "places, not shots"): the town square with its bakery, town hall,
// barber and the people who belong there. Painted-toon look from cartoon-3d-short: two-tone shading, black ink,
// saturated sky gradient, fog = horizon colour.
import * as THREE from "three";
import { box, toon, sign, canvasTex, geo, ink, rng, INK } from "./kit";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const SKY_TOP = "#2f86e0", SKY_HOR = "#c4e2f8";

const sky = () => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(SKY_TOP) }, hor: { value: new THREE.Color(SKY_HOR) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.02,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(h,0.8)),1.0);\n#include <colorspace_fragment>\n }",
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m);
  s.renderOrder = -10;
  return s;
};

const cobbleTex = () => {
  const t = canvasTex(512, 512, (g) => {
    g.fillStyle = "#b9ab93"; g.fillRect(0, 0, 512, 512);
    const r = rng(7);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const ox = (y % 2) * 32, l = 200 + r() * 22;
      g.fillStyle = `rgb(${l},${l - 12},${l - 34})`;
      g.beginPath(); g.roundRect(x * 64 + ox + 4, y * 64 + 4, 56, 56, 12); g.fill();
    }
    g.strokeStyle = "rgba(60,50,40,0.55)"; g.lineWidth = 3;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.beginPath(); g.roundRect(x * 64 + (y % 2) * 32 - 60 + 64, y * 64 + 4, 56, 56, 12); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
  return t;
};

type B = { x: number; z: number; w: number; h: number; d: number; wall: string; roof: string; face: number };
export const building = (root: THREE.Object3D, b: B, signText?: [string, string, string]) => {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z); g.rotation.y = b.face;
  root.add(g);
  box(g, b.w, b.h, b.d, b.wall, 0, b.h / 2, 0, 0.06);
  box(g, b.w + 0.3, 0.5, b.d + 0.3, "#e9e0cc", 0, b.h + 0.25, 0, 0.05); // cornice
  box(g, b.w + 0.2, 0.7, b.d + 0.2, "#8d8273", 0, 0.35, 0, 0.05); // plinth
  // low gable roof: triangle (depth x rise) extruded along the building width
  const rd = b.d + 0.6, rise = b.d * 0.32, rw = b.w + 0.6;
  const sh = new THREE.Shape(); sh.moveTo(-rd / 2, 0); sh.lineTo(rd / 2, 0); sh.lineTo(0, rise); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: rw, bevelEnabled: false }); rg.center();
  const roof = new THREE.Mesh(rg, toon(b.roof));
  roof.rotation.y = Math.PI / 2; roof.position.set(0, b.h + 0.5 + rise / 2, 0); roof.castShadow = true;
  ink(roof, rd, rise, rw, 0.06);
  g.add(roof);
  const zf = b.d / 2 + 0.05;
  // windows: two upper rows, warm practical glow
  for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) {
    const x = (i - 1) * (b.w / 3.2), y = b.h * (0.55 + row * 0.25);
    box(g, 1.6, 2.0, 0.2, "#efe6d2", x, y, zf, 0.04);
    box(g, 1.2, 1.6, 0.12, toon("#ffcf7a", 0.35), x, y, zf + 0.08, false);
    box(g, 0.12, 1.6, 0.14, "#efe6d2", x, y, zf + 0.12, false);
  }
  // door
  box(g, 2.2, 3.4, 0.3, "#6b3f2a", 0, 1.7 + 0.7, zf, 0.05);
  box(g, 2.8, 0.3, 0.6, "#d8ccb4", 0, 0.85, zf + 0.25, 0.04);
  if (signText) sign(g, signText[0], signText[1], signText[2], Math.min(b.w - 1.5, 8), 1.8, 0, b.h * 0.36 + 1.6, zf + 0.15);
  return g;
};

const tree = (root: THREE.Object3D, x: number, z: number, s = 1) => {
  box(root, 0.8 * s, 3 * s, 0.8 * s, "#7a5233", x, 1.5 * s, z, 0.05);
  box(root, 3.4 * s, 2.4 * s, 3.4 * s, "#5f9e3d", x, 3.8 * s, z, 0.06);
  box(root, 2.2 * s, 1.6 * s, 2.2 * s, "#6fb048", x, 5.6 * s, z, 0.06);
};
const lamp = (root: THREE.Object3D, x: number, z: number) => {
  box(root, 0.3, 6, 0.3, "#2f3540", x, 3, z, 0.04);
  box(root, 0.9, 1, 0.9, toon("#ffd98a", 0.6), x, 6.4, z, 0.05);
  box(root, 1.1, 0.25, 1.1, "#2f3540", x, 7.0, z, 0.04);
};
const bench = (root: THREE.Object3D, x: number, z: number, ry: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
  box(g, 3.2, 0.25, 1, "#a8743f", 0, 1, 0, 0.04); box(g, 3.2, 0.8, 0.2, "#a8743f", 0, 1.6, -0.45, 0.04);
  box(g, 0.25, 1, 0.9, "#2f3540", -1.3, 0.5, 0, 0.03); box(g, 0.25, 1, 0.9, "#2f3540", 1.3, 0.5, 0, 0.03);
};

export const COLORS = ["#ff5a5f", "#ffc21f", "#38b6ff", "#5fd068", "#b57bff", "#ff8fc7", "#ff9636"];
export const ball = new THREE.SphereGeometry(1, 20, 14), knot = new THREE.ConeGeometry(0.16, 0.24, 8);
const stringGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
export const inkBack = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const shine = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 });

export const balloon = (color: string, r = 0.8, line = 0.045, map?: THREE.Texture) => {
  const g = new THREE.Group();
  const mat = map ? new THREE.MeshToonMaterial({ map, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.25 }) : toon(color, 0.22);
  const b = new THREE.Mesh(ball, mat); b.scale.set(r, r * 1.14, r); b.castShadow = true;
  const o = new THREE.Mesh(ball, inkBack); o.scale.set(r + line, r * 1.14 + line, r + line);
  const k = new THREE.Mesh(knot, mat); k.scale.setScalar(r * 1.2); k.position.y = -r * 1.2;
  const s = new THREE.Mesh(ball, shine); s.scale.set(r * 0.13, r * 0.24, r * 0.06); s.position.set(-r * 0.42, r * 0.5, r * 0.8); s.rotation.z = -0.5;
  g.add(b, o, k, s);
  return g;
};
const UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
export class Str {
  m: THREE.Mesh;
  constructor(parent: THREE.Object3D, public r = 0.028, color = "#f7f3ea") { this.m = new THREE.Mesh(stringGeo, new THREE.MeshBasicMaterial({ color, fog: false })); this.m.frustumCulled = false; parent.add(this.m); }
  set(a: THREE.Vector3, b: THREE.Vector3, r = this.r) {
    D.subVectors(b, a); const l = D.length() || 1;
    this.m.position.copy(a).addScaledVector(D, 0.5); this.m.scale.set(r, l, r); this.m.quaternion.setFromUnitVectors(UP, D.multiplyScalar(1 / l));
  }
}
/** n balloons on strings above one owner; lives in the owner's root */
export class Bunch {
  g = new THREE.Group(); items: { b: THREE.Group; s: Str; p: THREE.Vector3 }[] = [];
  a: THREE.Vector3;
  constructor(parent: THREE.Object3D, n: number, seed = 0, base = 7.7, r = 0.8, anchor: [number, number, number] = [0, 3.9, -0.55]) {
    parent.add(this.g); this.a = new THREE.Vector3(...anchor);
    const R = r * 1.02 * Math.sqrt(n);
    for (let i = 0; i < n; i++) {
      const rr = n === 1 ? 0 : r * 1.12 * Math.sqrt(i + 0.35), an = i * 2.39996 + seed;
      const p = new THREE.Vector3(Math.cos(an) * rr, base + (R - rr) * 0.75 + ((i * 7 + seed) % 3) * 0.18 * r, Math.sin(an) * rr * 0.8 - 0.3);
      const b = balloon(COLORS[(i + Math.floor(seed)) % COLORS.length], r); this.g.add(b);
      this.items.push({ b, p, s: new Str(this.g) });
    }
  }
  /** show the first n; `since` = frames since the newest appeared; size scales balloon 0 */
  pose(f: number, n = this.items.length, since = 99, size = 1) {
    this.items.forEach((it, i) => {
      const on = i < n; it.b.visible = it.s.m.visible = on; if (!on) return;
      const k = (i === n - 1 && since < 8 ? [0.15, 0.5, 0.95, 1.25, 1.3, 1.15, 0.95, 1][Math.max(0, since)] : 1) * (i === 0 ? size : 1);
      it.b.scale.setScalar(k);
      it.b.position.set(it.p.x + Math.sin(f * 0.06 + i * 1.3) * 0.12, it.p.y + (k > 1.3 ? (k - 1) * 0.9 : 0) + Math.sin(f * 0.08 + i) * 0.08, it.p.z);
      it.b.rotation.z = Math.sin(f * 0.06 + i * 1.3) * 0.08;
      it.s.set(this.a, new THREE.Vector3(it.b.position.x, it.b.position.y - 0.95 * k * (it.b.children[0].scale.y), it.b.position.z));
    });
  }
}
/** static scenery -> one mesh per material (software GL chokes on thousands of draw calls) */
export const bake = (src: THREE.Group, dst: THREE.Group) => {
  src.updateMatrixWorld(true);
  const by = new Map<THREE.Material, { g: THREE.BufferGeometry[]; cast: boolean; recv: boolean }>();
  src.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (Array.isArray(m.material)) { const c = m.clone(false); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); dst.add(c); return; }
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
    const e = by.get(m.material) ?? { g: [], cast: false, recv: false };
    e.g.push(g); e.cast ||= m.castShadow; e.recv ||= m.receiveShadow; by.set(m.material, e);
  });
  by.forEach((e, mat) => { const m = new THREE.Mesh(mergeGeometries(e.g)!, mat); m.castShadow = e.cast; m.receiveShadow = e.recv; dst.add(m); });
};
export const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, color: string | THREE.Material, x: number, y: number, z: number, seg = 28, t: number | false = 0.06) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), typeof color === "string" ? toon(color) : color);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (t) ink(m, r1 * 2, h, r1 * 2, t); p.add(m); return m;
};

export const FOUNT: [number, number] = [0, -7], HILL: [number, number, number] = [0, 20, -132];
/** the shared town square, lit and baked. `extra` adds reel-specific scenery before baking. */
export const buildTown = (R: THREE.Group, sun: THREE.DirectionalLight, drops: THREE.Mesh[], extra?: (S: THREE.Group) => void) => {
    const S = new THREE.Group();
    R.add(sky());
    R.add(new THREE.HemisphereLight("#e6f3ff", "#c4b08c", 1.35));
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -32; sc.right = sc.top = 32; sc.near = 1; sc.far = 200;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; R.add(sun, sun.target);
    const gm = (toon("#fff") as THREE.MeshToonMaterial).gradientMap;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), new THREE.MeshToonMaterial({ map: cobbleTex(), gradientMap: gm }));
    (ground.material as THREE.MeshToonMaterial).map!.repeat.set(9, 9);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; R.add(ground);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), toon("#7cc25a")); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.15; R.add(grass);

    building(S, { x: -17, z: -25, w: 12, h: 11, d: 12, wall: "#ffd98f", roof: "#e0563b", face: 0 }, ["BAKERY", "#fff3d6", "#b5371c"]);
    building(S, { x: 0, z: -28, w: 14, h: 15, d: 14, wall: "#f29b72", roof: "#4663a8", face: 0 }, ["TOWN HALL", "#2f3b6c", "#ffe9a8"]);
    building(S, { x: 17, z: -25, w: 12, h: 10, d: 12, wall: "#8fd0e8", roof: "#3f77b5", face: 0 }, ["TOYS", "#ffffff", "#d0307a"]);
    const aw = box(S, 9, 0.3, 3, "#e8573f", -17, 5.4, -17.6, 0.05); aw.rotation.x = 0.35;
    const walls = ["#ffd9a0", "#f7a98a", "#fff0bd", "#a8dcc0", "#ffc4cf", "#c6b8f0"], roofs = ["#c9503a", "#4f6fae", "#8a5a3c", "#c0603f"];
    for (let i = 0; i < 4; i++) {
      building(S, { x: -36, z: -12 + i * 13, w: 12, h: 9 + (i % 2) * 2.5, d: 10, wall: walls[i], roof: roofs[i % 4], face: Math.PI / 2 });
      building(S, { x: 36, z: -12 + i * 13, w: 12, h: 10 - (i % 2) * 2, d: 10, wall: walls[(i + 2) % 6], roof: roofs[(i + 1) % 4], face: -Math.PI / 2 });
    }
    for (let i = 0; i < 5; i++) building(S, { x: -28 + i * 14, z: 38, w: 13, h: 9 + (i % 3) * 1.8, d: 10, wall: walls[(i + 3) % 6], roof: roofs[(i + 2) % 4], face: Math.PI });
    for (let i = 0; i < 6; i++) building(S, { x: -40 + i * 16, z: -48, w: 14, h: 11 + (i % 3) * 2, d: 12, wall: walls[i % 6], roof: roofs[i % 4], face: 0 });
    [[-27, -10], [27, -10], [-27, 20], [27, 22], [-13, 29], [13, 29], [-9, -19], [9, -19]].forEach(([x, z], i) => tree(S, x, z, 1 + (i % 2) * 0.2));
    [[-9, -13], [9, -13], [-16, 12], [16, 12]].forEach(([x, z]) => lamp(S, x, z));
    bench(S, 6, 3.2, 0); bench(S, -21, 6, Math.PI / 2);
    // fountain
    const [fx, fz] = FOUNT;
    cyl(S, 4.4, 4.6, 1.1, "#d9d3c8", fx, 0.55, fz); cyl(S, 3.9, 3.9, 0.1, toon("#5fc8f5", 0.25), fx, 1.12, fz, 28, false);
    cyl(S, 0.5, 0.7, 3.4, "#cfc8bb", fx, 1.7, fz - 2.2, 16); cyl(S, 1.5, 0.6, 0.5, "#d9d3c8", fx, 3.5, fz - 2.2, 20);
    for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(ball, toon("#a9e6ff", 0.4)); d.scale.setScalar(0.13); drops.push(d); R.add(d); }
    // grandma's hill
    const [hx, hy, hz] = HILL;
    cyl(S, 24, 62, hy, "#8bd062", hx, hy / 2, hz, 40, false);
    const top = new THREE.Group(); top.position.set(hx, hy, hz); S.add(top);
    building(top, { x: 0, z: -11, w: 13, h: 9, d: 10, wall: "#ffc4d6", roof: "#7b5bc4", face: 0 }, ["GRANDMA", "#fffaf0", "#7b3fa8"]);
    tree(top, -11, -8, 1.3); tree(top, 11, -9, 1.1);
    for (let i = 0; i < 9; i++) { if (Math.abs(i - 4) < 2) continue; box(top, 0.35, 1.7, 0.25, "#ffffff", -10 + i * 2.5, 0.85, 7, 0.04); box(top, 2.6, 0.25, 0.15, "#ffffff", -10 + i * 2.5, 1.1, 7, 0.03); }
    const r = rng(11);
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, q = 8 + r() * 14; if (Math.sin(a) * q < -4) continue; box(top, 0.4, 0.4, 0.4, COLORS[i % 7], Math.cos(a) * q, 0.3, Math.sin(a) * q, 0.03); }
    // clouds
    const cm = toon("#ffffff", 0.35);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.283 + r() * 0.2, q = 105 + r() * 90, x = Math.cos(a) * q, z = Math.sin(a) * q - 30, y = 38 + r() * 60, s = 5 + r() * 5;
      for (let j = 0; j < 3; j++) box(S, s * (2 - j * 0.45), s * 0.7, s, cm, x + (j - 1) * s * 0.8, y + (j === 1 ? s * 0.45 : 0), z + j, false);
    }
    extra?.(S);
    bake(S, R);
};
export const heart = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.7, y - s * 0.1, x - s * 0.9, y - s * 1.2, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.9, y - s * 1.2, x + s * 1.7, y - s * 0.1, x, y + s); g.fill();
};

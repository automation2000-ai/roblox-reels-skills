// The machinery every reel shares: word times, shots, stickers, camera creep and shake, and a kit of poses.
// A reel only writes story.ts (and props.ts when it needs new things). Do not put story here.
import * as THREE from "three";
import words from "./words.json";
import total from "./total.json";
import { canvasTex, makeSticker, poseSticker, smooth, Sticker, toon } from "./kit";
import { ball, COLORS, FOUNT } from "./world";
import { PLACES, PlaceName, Stage, V } from "./places";
import { Char, Expr } from "./chars";
import { Moves, Name, mix, lin, ease, spring, hit } from "./moves";
import { Goose } from "./goose";

export type { V, PlaceName, Expr };
export { Char, smooth, mix, lin, ease, spring, hit };
export type { Name };
export const FPS = 30, TOTAL: number = total.total;

// ---- time: everything hangs on a spoken word
const byLine: { w: string; s: number; e: number }[][] = [];
for (const w of words as { w: string; line: number; s: number; e: number }[]) (byLine[w.line] ||= []).push(w);
const word = (l: number, i: number) => { const w = byLine[l]?.[i]; if (!w) throw new Error(`story: line ${l} has no word ${i} (${byLine[l] ? byLine[l].map((x, k) => `${k}=${x.w}`).join(" ") : `script has ${byLine.length} lines`})`); return w; };
/** frame where word i of script line l starts (both count from 0) */
export const W = (l: number, i = 0) => Math.round(word(l, i).s * FPS);
/** frame where line l ends */
export const E = (l: number) => Math.round(word(l, (byLine[l]?.length ?? 1) - 1).e * FPS);
/** same references as reel.json: "3:2", "3:2+6", "3:end-4" or a shot-free frame number */
export const at = (r: string | number) => { if (typeof r === "number") return r; const m = /^(\d+):(\d+|end)([+-]\d+)?$/.exec(r); if (!m) throw new Error(`bad time reference "${r}"`); return (m[2] === "end" ? E(+m[1]) : W(+m[1], +m[2])) + Number(m[3] ?? 0); };

/** camera moves, on top of the slow creep. The number is how much:
 *  push/pull: share of the way to the subject (0.3) | orbit: degrees around it | truck/crane: units sideways/up, ending on the framing you wrote
 *  zoom: degrees of lens punched in on the cut, or at a frame [kind, amount, frame] | whip: fast pan in from that side (degrees) | hand: held by hand (1) */
export type Move = ["push" | "pull" | "orbit" | "truck" | "crane" | "zoom" | "whip" | "hand", number, number?];
export type Shot = { a: number; name: string; place: PlaceName; p: V; l: V; fov: number; creep: number; cam: Move[] };
/** a cut two frames before a word. p = camera, l = what it looks at. Without them the place's tested camera is used. */
export const shot = (l: number, i: number, name: string, place: PlaceName, p?: V, look?: V, fov?: number, creep = 0.004, ...cam: Move[]): Shot => {
  const c = PLACES[place].cam; return { a: l + i === 0 ? 0 : W(l, i) - 2, name, place, p: p ?? c.p, l: look ?? c.l, fov: fov ?? (p ? 50 : c.fov), creep, cam };
};
export type StickerDef = { text: string; color: string; size: number; from: number; to: number; pos: V };
export const YELLOW = "#ffd21f", RED = "#ff5a4a", WHITE = "#ffffff";
export const sticker = (text: string, color: string, size: number, from: number, to: number, ...pos: V): StickerDef => ({ text, color, size, from, to, pos });

export type Story = { SHOTS: Shot[]; STICKERS: StickerDef[]; KICKS: [number, number][]; POSES: Record<string, (k: Kit, t: number) => void>; setup?: (k: Kit) => void };

/** where the camera is t frames into a shot that lasts len frames */
export const camera = (S: Shot, t: number, len: number) => {
  const p = new THREE.Vector3(...S.p), l = new THREE.Vector3(...S.l), whole = ease(t, 0, len); let fov = S.fov, roll = 0;
  p.lerp(l, Math.min(0.3, S.creep * t));
  for (const [k, n, from] of S.cam) {
    if (k === "push") p.lerp(l, n * whole);
    if (k === "pull") p.lerp(l, n * (1 - whole));
    if (k === "orbit") { p.sub(l).applyAxisAngle(new THREE.Vector3(0, 1, 0), ((n * Math.PI) / 180) * (whole - 0.5)).add(l); }
    if (k === "truck") { p.x -= n * (1 - whole); l.x -= n * 0.55 * (1 - whole); }
    if (k === "crane") p.y -= n * (1 - whole);
    if (k === "zoom") fov -= n * spring(from === undefined ? t + 1 : S.a + t - from, 0.45);
    if (k === "whip") { const q = Math.exp(-t * 0.62); l.sub(p).applyAxisAngle(new THREE.Vector3(0, 1, 0), ((-n * Math.PI) / 180) * q).add(p); roll += (n > 0 ? 1 : -1) * 0.05 * q; }
    if (k === "hand") { const f = S.a + t; l.x += (Math.sin(f * 0.11) + Math.sin(f * 0.23 + 1) * 0.6) * 0.09 * n; l.y += (Math.sin(f * 0.13 + 2) + Math.sin(f * 0.29) * 0.5) * 0.08 * n; roll += Math.sin(f * 0.09) * 0.007 * n; }
  }
  return { p, l, fov, roll };
};

/** mistakes that cost a whole render when they are found late */
export const check = (s: Story) => {
  const out: string[] = [], seen = new Set<string>();
  s.SHOTS.forEach((q, i) => {
    if (seen.has(q.name)) out.push(`shot name "${q.name}" is used twice`); seen.add(q.name);
    if (!s.POSES[q.name]) out.push(`shot "${q.name}" has no entry in POSES`);
    if (i && q.a <= s.SHOTS[i - 1].a) out.push(`shot "${q.name}" starts at frame ${q.a}, not after "${s.SHOTS[i - 1].name}" (${s.SHOTS[i - 1].a})`);
    const len = (s.SHOTS[i + 1]?.a ?? TOTAL) - q.a, inside = ["bakery", "classroom", "market", "bedroom", "arcade", "library", "haunted", "aisle9", "bus"].includes(q.place), side = q.place === "bus" ? 4.2 : q.place === "aisle9" ? 4.4 : 8.4;
    for (let t = 0; t <= len; t += 4) { const { p } = camera(q, t, len), bad = ["square", "night"].includes(q.place) && p.z >= 32 ? "inside the houses (z 32 and up)" : inside && Math.abs(p.x) > side ? `outside the side wall (x ${side})` : p.y < 0.3 ? "under the ground" : ""; if (bad) { out.push(`shot "${q.name}": ${t} frames in, the camera is ${bad} and films black; change the camera or its move`); break; } }
  });
  for (const n of Object.keys(s.POSES)) if (!seen.has(n)) out.push(`POSES has "${n}" but no shot uses it`);
  return out;
};

/** what a pose function works with. Everything is reset before each frame, so a pose only says what is there now. */
export class Kit extends Moves {
  stage = new Stage(); goose: Goose; props: THREE.Object3D[] = []; lines: THREE.Mesh; linesOn = 0;
  private puffs: THREE.Group[] = []; private np = 0; private bits: THREE.Mesh[] = [];
  constructor() {
    super(); this.root = this.stage.root; this.goose = new Goose(this.root);
    for (let i = 0; i < 12; i++) { const p = new THREE.Group(); for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(ball, toon("#ffffff", 0.5)); m.userData.a = j * 0.9; p.add(m); } this.puffs.push(p); this.root.add(p); }
    const bit = new THREE.BoxGeometry(0.34, 0.2, 0.04); for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(bit, toon(COLORS[i % 7], 0.45)); this.bits.push(m); this.root.add(m); }
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, map: canvasTex(720, 1280, (g) => { g.translate(360, 560); g.fillStyle = "#ffffff"; for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 430 + ((i * 97) % 190), w = 0.012 + (i % 4) * 0.007; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a - w) * 1100, Math.sin(a - w) * 1100); g.lineTo(Math.cos(a + w) * 1100, Math.sin(a + w) * 1100); g.fill(); } }) })); this.lines.renderOrder = 900; this.root.add(this.lines);
  }
  protected endOf(l: number) { return E(l); }
  /** register a prop: hidden each frame until show() places it */
  prop<T extends THREE.Object3D>(o: T): T { this.props.push(o); o.visible = false; this.root.add(o); return o; }
  reset(f: number) { this.f = f; this.np = 0; this.linesOn = 0; this.resetCast(); [...this.props, ...this.puffs, ...this.bits, this.goose.root].forEach((o) => (o.visible = false)); }
  /** after the pose: loose cloth, comic lines in front of the lens */
  finish(cam: THREE.PerspectiveCamera) {
    this.loose(); this.lines.visible = this.linesOn > 0; if (!this.lines.visible) return;
    const h = 2 * Math.tan((cam.fov * Math.PI) / 360), z = 1; (this.lines.material as THREE.MeshBasicMaterial).opacity = this.linesOn; this.lines.position.set(0, 0, -z).applyMatrix4(cam.matrixWorld); this.lines.quaternion.setFromRotationMatrix(cam.matrixWorld); const k = 1.03 + (this.f >> 1) % 3 * 0.03; this.lines.scale.set(h * cam.aspect * k, h * k, 1);
  }
  /** white comic lines around the picture from frame a, for a shock or a dash */
  focus(a: number, len = 14) { const t = this.f - a; if (t >= 0 && t < len) this.linesOn = Math.min(1, (len - t) / 5); }
  /** paper bits bursting up from a spot at frame a */
  confetti(a: number, x: number, y: number, z: number) { const t = this.f - a; if (t < 0 || t > 80) return; this.bits.forEach((m, i) => { const q = i * 2.39996, v = 0.12 + (i % 9) * 0.045, u = 0.75 + (i % 7) * 0.08, d = (1 - Math.exp(-t * 0.07)) / 0.07; m.visible = true; m.position.set(x + Math.cos(q) * v * d, y + u * d - 0.075 * t - 0.0011 * t * t + Math.sin(t * 0.2 + i) * 0.1, z + Math.sin(q) * v * d * 0.6); m.rotation.set(t * 0.21 + i, t * 0.13 + i * 2, i); if (m.position.y < 0.05) m.visible = false; }); }
  show(o: THREE.Object3D, x: number, y: number, z: number, s = 1, ry = 0, rz = 0, rx = 0) { o.visible = true; o.position.set(x, y, z); o.scale.setScalar(Math.max(0.001, s)); o.rotation.set(rx, ry, rz, "YXZ"); }
  /** scale for a thing that popped in at frame a */
  pop(a: number) { const n = this.f - a; return n < 0 ? 0 : n < 7 ? [0.2, 0.6, 1.05, 1.25, 1.18, 1.04, 0.98][n] : 1; }
  /** cloud of dust that starts at frame a */
  puff(a: number, x: number, y: number, z: number, s = 1) { const t = this.f - a; if (t < 0 || t > 13 || this.np >= this.puffs.length) return; const g = this.puffs[this.np++]; g.visible = true; g.position.set(x, y, z); g.children.forEach((m) => { const q = m.userData.a as number, e = 1 - Math.pow(1 - t / 13, 2); m.position.set(Math.cos(q) * e * 2 * s, 0.4 + (0.5 + Math.sin(q * 2) * 0.5) * e * 1.6 * s, Math.sin(q) * e * 1.4 * s); m.scale.setScalar(0.7 * s * (1 - t / 13) + 0.01); }); }
}

export class Director {
  k = new Kit(); stickers: Sticker[];
  constructor(public s: Story, public scene: THREE.Scene) {
    scene.add(this.k.root); s.setup?.(this.k);
    this.stickers = s.STICKERS.map((d) => { const q = makeSticker(d.text, d.color, d.size, d.from, d.to - d.from, new THREE.Vector3(...d.pos)); q.sprite.material.fog = false; this.k.root.add(q.sprite); return q; });
  }
  update(f: number, cam: THREE.PerspectiveCamera) {
    const { SHOTS, KICKS, POSES } = this.s, k = this.k; let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].a <= f) i++;
    const S = SHOTS[i], t = f - S.a, sq = S.place === "square" || S.place === "night";
    k.stage.show(S.place, this.scene); k.reset(f); POSES[S.name](k, t);
    k.stage.drops.forEach((m, j) => { const q = ((f * 1.4 + j * 7.3) % 40) / 40, a = j * 2.4; m.visible = sq; m.position.set(FOUNT[0] + Math.cos(a) * q * 2.6, 3.8 + 3.2 * q - 6 * q * q, FOUNT[1] - 2.2 + Math.sin(a) * q * 2.2); m.scale.setScalar(0.13); });
    const len = (SHOTS[i + 1]?.a ?? TOTAL) - S.a, { p, l, fov, roll } = camera(S, t, len); let kick = 0;
    for (const [a, q] of KICKS) { const n = f - a; if (n >= 0 && n < 8 && a >= S.a - 3) kick += (n % 2 ? -1 : 1) * (1 - n / 8) * q; }
    cam.position.copy(p); cam.fov = fov; cam.lookAt(l.x + kick, l.y + kick * 0.7, l.z); cam.rotateZ(kick * 0.04 + roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); k.finish(cam);
    k.stage.aim(S.l[0], S.l[2]); k.root.updateMatrixWorld(true); this.stickers.forEach((q) => poseSticker(q, f));
  }
}

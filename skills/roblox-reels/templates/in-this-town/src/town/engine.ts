// The machinery every reel shares: word times, shots, stickers, camera creep and shake, and a kit of poses.
// A reel only writes story.ts (and props.ts when it needs new things). Do not put story here.
import * as THREE from "three";
import words from "./words.json";
import total from "./total.json";
import { makeSticker, poseSticker, smooth, Sticker, toon } from "./kit";
import { ball, FOUNT } from "./world";
import { PLACES, PlaceName, Stage, V } from "./places";
import { Char, Expr } from "./chars";
import { HeroName, makeHero } from "./heroes";
import { Goose } from "./goose";

export type { V, PlaceName, Expr };
export { Char, smooth };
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

export type Shot = { a: number; name: string; place: PlaceName; p: V; l: V; fov: number; creep: number };
/** a cut two frames before a word. p = camera, l = what it looks at. Without them the place's tested camera is used. */
export const shot = (l: number, i: number, name: string, place: PlaceName, p?: V, look?: V, fov?: number, creep = 0.004): Shot => {
  const c = PLACES[place].cam; return { a: l + i === 0 ? 0 : W(l, i) - 2, name, place, p: p ?? c.p, l: look ?? c.l, fov: fov ?? (p ? 50 : c.fov), creep };
};
export type StickerDef = { text: string; color: string; size: number; from: number; to: number; pos: V };
export const YELLOW = "#ffd21f", RED = "#ff5a4a", WHITE = "#ffffff";
export const sticker = (text: string, color: string, size: number, from: number, to: number, ...pos: V): StickerDef => ({ text, color, size, from, to, pos });

export type Story = { SHOTS: Shot[]; STICKERS: StickerDef[]; KICKS: [number, number][]; POSES: Record<string, (k: Kit, t: number) => void>; setup?: (k: Kit) => void };

/** mistakes that cost a whole render when they are found late */
export const check = (s: Story) => {
  const out: string[] = [], seen = new Set<string>();
  s.SHOTS.forEach((q, i) => {
    if (seen.has(q.name)) out.push(`shot name "${q.name}" is used twice`); seen.add(q.name);
    if (!s.POSES[q.name]) out.push(`shot "${q.name}" has no entry in POSES`);
    if (i && q.a <= s.SHOTS[i - 1].a) out.push(`shot "${q.name}" starts at frame ${q.a}, not after "${s.SHOTS[i - 1].name}" (${s.SHOTS[i - 1].a})`);
    if (["square", "night"].includes(q.place) && q.p[2] >= 32) out.push(`shot "${q.name}": camera z ${q.p[2]} is inside the houses, the picture goes black; stay below 32`);
  });
  for (const n of Object.keys(s.POSES)) if (!seen.has(n)) out.push(`POSES has "${n}" but no shot uses it`);
  return out;
};

const blink = (f: number, s: number) => (f + Math.floor(s * 37)) % 67 < 3;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0..1 while f goes from a to b */
export const lin = (f: number, a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));

export type Name = HeroName | "mia";
/** what a pose function works with. Everything is reset before each frame, so a pose only says what is there now. */
export class Kit {
  f = 0; stage = new Stage(); root = this.stage.root; cast = {} as Record<Name, Char>; goose: Goose; props: THREE.Object3D[] = [];
  private puffs: THREE.Group[] = []; private np = 0;
  constructor() {
    this.goose = new Goose(this.root);
    for (let i = 0; i < 12; i++) { const p = new THREE.Group(); for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(ball, toon("#ffffff", 0.5)); m.userData.a = j * 0.9; p.add(m); } this.puffs.push(p); this.root.add(p); }
  }
  /** the character, built the first time it is asked for */
  hero(n: Name): Char {
    if (this.cast[n]) return this.cast[n];
    const c = (this.cast[n] = n === "mia" ? new Char({ skin: "#f0c7a2", shirt: "#35b56a", pants: "#4a3f35", hair: "#e8752b", hairStyle: "pony", hat: "#fff" }) : makeHero(n));
    c.root.rotation.order = "YXZ"; c.root.userData.s = c.root.scale.x; c.root.visible = false; this.root.add(c.root); return c;
  }
  /** register a prop: hidden each frame until show() places it */
  prop<T extends THREE.Object3D>(o: T): T { this.props.push(o); o.visible = false; this.root.add(o); return o; }
  reset(f: number) {
    this.f = f; this.np = 0;
    for (const h of Object.values(this.cast)) { [h.armL, h.armR, h.legL, h.legR, h.head, h.hips].forEach((g) => g.rotation.set(0, 0, 0)); h.head.position.set(0, 4, 0); h.hips.position.set(0, 0, 0); h.root.visible = false; h.root.scale.setScalar(h.root.userData.s); }
    [...this.props, ...this.puffs, this.goose.root].forEach((o) => (o.visible = false));
  }
  /** stand a character somewhere; ry turns it (0 = faces the camera side) */
  put(n: Name, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) { const h = this.hero(n); h.root.visible = true; h.root.position.set(x, y, z); h.root.rotation.set(rx, ry, rz); this.breathe(n); return h; }
  face(n: Name, e: Expr, talk = false) { this.hero(n).setFace(e, talk, !["shocked", "awe"].includes(e) && blink(this.f, n.length * 0.3 + n.charCodeAt(0) * 0.1)); }
  /** true while words of line l are spoken, flapping like a mouth */
  says(l: number, i = 0) { return this.f >= W(l, i) && this.f < E(l) && (this.f >> 1) % 3 !== 0; }
  breathe(n: Name) { this.hero(n).hips.position.y = Math.sin(this.f * 0.09 + n.charCodeAt(0)) * 0.03; }
  hips(n: Name) { const h = this.hero(n); h.armL.rotation.z = -0.85; h.armR.rotation.z = 0.85; }
  /** arms in the air, waving */
  up(n: Name, a = 2.75) { const h = this.hero(n), q = n.charCodeAt(0); h.armL.rotation.z = -a + Math.sin(this.f * 0.5 + q) * 0.16; h.armR.rotation.z = a - Math.sin(this.f * 0.5 + q) * 0.16; }
  walk(n: Name, k = 1) { const h = this.hero(n), q = this.f * 0.38 + n.charCodeAt(0); h.legL.rotation.x = Math.sin(q) * 0.6 * k; h.legR.rotation.x = -Math.sin(q) * 0.6 * k; h.armL.rotation.x = -Math.sin(q) * 0.5 * k; h.armR.rotation.x = Math.sin(q) * 0.5 * k; h.hips.position.y = Math.abs(Math.cos(q)) * 0.1 * k; }
  run(n: Name) { const h = this.hero(n), q = this.f * 0.95 + n.charCodeAt(0); h.legL.rotation.x = Math.sin(q) * 1.05; h.legR.rotation.x = -Math.sin(q) * 1.05; h.armL.rotation.z = -2.5 + Math.sin(q * 1.3) * 0.45; h.armR.rotation.z = 2.5 + Math.cos(q * 1.3) * 0.45; h.hips.position.y = Math.abs(Math.cos(q)) * 0.35; }
  dance(n: Name) { const h = this.hero(n), q = this.f * 0.33 + (n.charCodeAt(0) % 2) * Math.PI; h.root.position.y += Math.abs(Math.sin(q)) * 0.55; h.hips.rotation.z = Math.sin(q) * 0.12; h.head.rotation.z = -Math.sin(q) * 0.14; h.armL.rotation.z = -1.6 + Math.sin(q) * 1.0; h.armR.rotation.z = 1.6 + Math.sin(q) * 1.0; }
  shiver(n: Name, a = 0.03) { this.hero(n).root.position.x += Math.sin(this.f * 2.1) * a; }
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
    const c = Math.min(0.3, S.creep * t); let kick = 0;
    for (const [a, q] of KICKS) { const n = f - a; if (n >= 0 && n < 8 && a >= S.a - 3) kick += (n % 2 ? -1 : 1) * (1 - n / 8) * q; }
    cam.position.set(mix(S.p[0], S.l[0], c), mix(S.p[1], S.l[1], c), mix(S.p[2], S.l[2], c)); cam.fov = S.fov; cam.lookAt(S.l[0] + kick, S.l[1] + kick * 0.7, S.l[2]); cam.rotateZ(kick * 0.04); cam.updateProjectionMatrix();
    k.stage.aim(S.l[0], S.l[2]); k.root.updateMatrixWorld(true); this.stickers.forEach((q) => poseSticker(q, f));
  }
}

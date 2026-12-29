// How characters move. Every move is worked out from the frame number alone, because frames are filmed out of order.
// n = who, a = the frame a move starts (use W(line, word)). Moves add up: put() first, then a move, then face() or say().
import * as THREE from "three";
import { Char, Expr } from "./chars";
import { HeroName, makeHero } from "./heroes";
import words from "./words.json";
import timing from "./total.json";

export type Name = HeroName | "mia";
export type Side = "l" | "r";
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0..1 while f goes from a to b, straight */
export const lin = (f: number, a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));
/** slow in, slow out */
export const ease = (f: number, a: number, b: number) => { const t = lin(f, a, b); return t * t * (3 - 2 * t); };
/** shoots past the goal and settles; n = frames since the start */
export const spring = (n: number, speed = 0.3) => (n <= 0 ? 0 : 1 - Math.exp(-n * speed) * Math.cos(n * speed * 1.55));
/** quick up, soft down: one hit of energy */
export const hit = (n: number, len = 9) => (n < 0 || n > len ? 0 : n < 2 ? (n + 1) / 3 : Math.pow(1 - (n - 2) / (len - 2), 2));

const starts: number[][] = []; for (const w of words as { line: number; s: number }[]) (starts[w.line] ||= []).push(Math.round(w.s * 30));
const seed = (n: string) => n.charCodeAt(0) * 1.7 + n.length * 2.3;

export abstract class Moves {
  f = 0; root!: THREE.Group; cast = {} as Record<Name, Char>;
  abstract puff(a: number, x: number, y: number, z: number, s?: number): void;
  /** the character, built the first time it is asked for */
  hero(n: Name): Char {
    if (this.cast[n]) return this.cast[n];
    const c = (this.cast[n] = n === "mia" ? new Char({ skin: "#f0c7a2", shirt: "#35b56a", pants: "#4a3f35", hair: "#e8752b", hairStyle: "pony", hat: "#fff" }) : makeHero(n));
    c.root.rotation.order = "YXZ"; c.root.userData.s = c.root.scale.x; c.root.visible = false; this.root.add(c.root);
    for (const k of ["cape", "tail", "key"]) { const o = c.root.getObjectByName(k); if (o) { o.userData.r = o.rotation.clone(); (c.root.userData.loose ||= []).push(o); } }
    return c;
  }
  protected resetCast() {
    for (const h of Object.values(this.cast)) { this.joints(h).forEach((g) => g.rotation.set(0, 0, 0)); h.head.position.set(0, 4, 0); h.hips.position.set(0, 0, 0); h.root.visible = false; h.root.scale.setScalar(h.root.userData.s); h.root.userData.eyes = [0, 0]; h.root.userData.speed = 0; }
  }
  private joints(h: Char) { return [h.armL, h.armR, h.legL, h.legR, h.head, h.hips]; }

  // ---- standing and faces
  /** stand a character somewhere; ry turns it (0 = toward the camera side) */
  put(n: Name, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) { const h = this.hero(n); h.root.visible = true; h.root.position.set(x, y, z); h.root.rotation.set(rx, ry, rz); this.idle(n); return h; }
  /** alive while doing nothing: breathing, weight from foot to foot, small head turns */
  idle(n: Name) { const h = this.hero(n), q = this.f * 0.075 + seed(n); h.hips.position.y = Math.sin(q * 1.4) * 0.035; h.hips.rotation.z = Math.sin(q * 0.55) * 0.018; h.head.rotation.set(Math.sin(q * 0.8) * 0.025, Math.sin(q * 0.43) * 0.06, -Math.sin(q * 0.55) * 0.03); h.armL.rotation.z = -0.07 - Math.sin(q * 1.4) * 0.025; h.armR.rotation.z = 0.07 + Math.sin(q * 1.4) * 0.025; }
  /** completely still, for frozen people: call after put() and before the pose */
  freeze(n: Name) { const h = this.hero(n); this.joints(h).forEach((g) => g.rotation.set(0, 0, 0)); h.hips.position.y = 0; }
  face(n: Name, e: Expr, talk: boolean | number = false) { const h = this.hero(n), [x, y] = h.root.userData.eyes ?? [0, 0]; h.setFace(e, talk, !["shocked", "awe"].includes(e) && (this.f + Math.floor(seed(n) * 11)) % 67 < 3, x, y); }
  /** eyes and head toward something: x -1 left .. 1 right (as seen on screen), y -1 down .. 1 up. Call before face() */
  look(n: Name, x: number, y = 0, k = 1) { const h = this.hero(n); h.root.userData.eyes = [x * 11 * k, -y * 11 * k]; h.head.rotation.y += x * 0.42 * k; h.head.rotation.x -= y * 0.28 * k; }
  /** mouth shape while words of line l are spoken: 0 shut, 1 small, 2 wide */
  says(l: number, i = 0) { const s = starts[l]; if (!s || this.f < s[i] || this.f >= this.endOf(l)) return 0; const n = this.f - [...s].reverse().find((x) => x <= this.f)!; return [1, 2, 2, 1, 0, 0][(n >> 1) % 6]; }
  protected abstract endOf(l: number): number;
  /** face + talking body: a nod and a hand on every word of line l */
  say(n: Name, l: number, e: Expr, i = 0) {
    const h = this.hero(n), s = starts[l] ?? []; this.face(n, e, this.says(l, i)); if (this.f >= this.endOf(l)) return;
    s.forEach((a, k) => { if (k < i) return; const q = hit(this.f - a, 10), arm = k % 2 ? h.armL : h.armR, side = k % 2 ? -1 : 1; h.head.rotation.x += q * 0.13; h.hips.position.y -= q * 0.06; arm.rotation.x -= q * 0.75; arm.rotation.z += side * q * 0.28; h.hips.rotation.y += side * q * 0.07; });
  }

  // ---- blends: from the pose so far to a new one
  /** moves smoothly into the pose made by fn, starting at frame a. snap = shoots past and settles */
  to(n: Name, a: number, len: number, fn: () => void, snap = false) {
    const h = this.hero(n), J = this.joints(h), before = J.map((g) => [g.rotation.x, g.rotation.y, g.rotation.z]), y = h.hips.position.y; if (this.f < a) return; fn();
    const q = snap ? spring(this.f - a, 4.2 / len) : ease(this.f, a, a + len); J.forEach((g, i) => g.rotation.set(mix(before[i][0], g.rotation.x, q), mix(before[i][1], g.rotation.y, q), mix(before[i][2], g.rotation.z, q))); h.hips.position.y = mix(y, h.hips.position.y, q);
  }
  /** rubber body: s < 1 flat and wide, s > 1 long and thin */
  squash(n: Name, s: number) { const h = this.hero(n), k = h.root.userData.s, w = 1 / Math.sqrt(s); h.root.scale.set(k * w, k * s, k * w); }

  // ---- poses
  hips(n: Name) { const h = this.hero(n); h.armL.rotation.z = -0.85; h.armR.rotation.z = 0.85; h.hips.rotation.z += 0.03; }
  /** arms in the air, waving */
  up(n: Name, a = 2.75) { const h = this.hero(n), q = this.f * 0.5 + seed(n); h.armL.rotation.z = -a + Math.sin(q) * 0.2; h.armR.rotation.z = a - Math.sin(q + 0.6) * 0.2; h.head.rotation.x -= 0.1; }
  /** points: "l"/"r" to that side of the screen, or at the viewer */
  point(n: Name, where: Side | "you" | "up") { const h = this.hero(n), b = Math.sin(this.f * 0.3) * 0.05; if (where === "l") { h.armL.rotation.set(0, 0, -1.5 + b); h.head.rotation.y -= 0.35; } else if (where === "r") { h.armR.rotation.set(0, 0, 1.5 + b); h.head.rotation.y += 0.35; } else if (where === "up") { h.armR.rotation.set(0, 0, 2.95 + b); h.head.rotation.x -= 0.3; } else { h.armR.rotation.set(-1.35 + b, 0, -0.12); h.hips.rotation.y += 0.12; } }
  wave(n: Name) { const h = this.hero(n); h.armR.rotation.set(0, 0, 2.6 + Math.sin(this.f * 0.55) * 0.38); h.hips.rotation.z += 0.05; h.head.rotation.z -= 0.1; }
  /** hand on the chin */
  think(n: Name) { const h = this.hero(n); h.armR.rotation.set(-1.5, 0, -0.62); h.armL.rotation.set(-0.7, 0, 0.55); h.head.rotation.z += 0.13; h.head.rotation.x += 0.06 + Math.sin(this.f * 0.12) * 0.04; }
  shrug(n: Name) { const h = this.hero(n); h.armL.rotation.set(-0.65, 0, -0.8); h.armR.rotation.set(-0.65, 0, 0.8); h.head.rotation.z += 0.16; h.hips.position.y += 0.06; }
  /** both hands on the head */
  panic(n: Name) { const h = this.hero(n), s = Math.sin(this.f * 1.1) * 0.06; h.armL.rotation.set(-0.25, 0, -2.75 + s); h.armR.rotation.set(-0.25, 0, 2.75 + s); h.head.rotation.y += Math.sin(this.f * 0.7) * 0.22; h.hips.rotation.y += Math.sin(this.f * 0.7) * 0.08; }
  /** sits; put the character about 1.4 lower than the seat top needs */
  sit(n: Name) { const h = this.hero(n), q = this.f * 0.16 + seed(n); h.legL.rotation.x = -1.45 + Math.sin(q) * 0.12; h.legR.rotation.x = -1.45 - Math.sin(q) * 0.12; h.armL.rotation.x = h.armR.rotation.x = -0.55; }
  cry(n: Name) { const h = this.hero(n), q = Math.abs(Math.sin(this.f * 0.32)); h.armL.rotation.set(-2.1, 0, 0.5); h.armR.rotation.set(-2.1, 0, -0.5); h.head.rotation.x += 0.28; h.hips.position.y -= q * 0.12; h.hips.rotation.x += 0.1 + q * 0.04; }
  laugh(n: Name) { const h = this.hero(n), q = Math.abs(Math.sin(this.f * 0.48)); h.armL.rotation.set(-0.95, 0, 0.55); h.armR.rotation.set(-0.95, 0, -0.55); h.head.rotation.x -= 0.22 - q * 0.12; h.hips.rotation.x -= 0.1; h.hips.position.y += q * 0.16; }

  // ---- moving on the spot
  walk(n: Name, k = 1, phase = this.f * 0.42 + seed(n)) { const h = this.hero(n), s = Math.sin(phase), c = Math.cos(phase); h.legL.rotation.x = s * 0.72 * k; h.legR.rotation.x = -s * 0.72 * k; h.armL.rotation.set(-s * 0.7 * k, 0, -0.1); h.armR.rotation.set(s * 0.7 * k, 0, 0.1); h.hips.position.y = Math.abs(c) * 0.2 * k; h.hips.rotation.set(0.05 * k, s * 0.1 * k, c * 0.055 * k); h.head.rotation.set(-0.03 * k, -s * 0.08 * k, -c * 0.05 * k); h.root.userData.speed = 0.6 * k; }
  run(n: Name, scared = false) { const h = this.hero(n), q = this.f * 0.82 + seed(n), s = Math.sin(q), c = Math.cos(q); h.legL.rotation.x = s * 1.15; h.legR.rotation.x = -s * 1.15; if (scared) { h.armL.rotation.set(0, 0, -2.6 + Math.sin(q * 1.3) * 0.45); h.armR.rotation.set(0, 0, 2.6 + Math.cos(q * 1.3) * 0.45); } else { h.armL.rotation.set(-0.5 - s * 1.15, 0, 0.12); h.armR.rotation.set(-0.5 + s * 1.15, 0, -0.12); } h.hips.position.y = Math.abs(c) * 0.45; h.hips.rotation.set(scared ? -0.06 : 0.24, s * 0.16, c * 0.05); h.head.rotation.set(scared ? 0 : -0.18, -s * 0.12, 0); this.squash(n, 1 + (Math.abs(c) - 0.5) * 0.09); h.root.userData.speed = 1; }
  sneak(n: Name) { const h = this.hero(n), q = this.f * 0.2 + seed(n), s = Math.sin(q); h.legL.rotation.x = Math.max(-0.15, s) * -1.1; h.legR.rotation.x = Math.max(-0.15, -s) * -1.1; h.armL.rotation.set(-1.25 + s * 0.2, 0, 0.15); h.armR.rotation.set(-1.25 - s * 0.2, 0, -0.15); h.hips.rotation.set(0.2, 0, s * 0.07); h.hips.position.y = -0.1 + Math.abs(s) * 0.12; h.head.rotation.set(-0.1, Math.sin(q * 0.5) * 0.45, 0); }
  /** style 0 bounce, 1 side to side, 2 twist, 3 disco point. Left out, each character has its own */
  dance(n: Name, style = Math.floor(seed(n)) % 4) {
    const h = this.hero(n), q = (this.f * Math.PI * timing.bpm) / 1800, s = Math.sin(q), c = Math.cos(q), b = Math.abs(s); // one bounce per beat of the music
    if (style === 0) { h.armL.rotation.set(0, 0, -2.2 - s * 0.55); h.armR.rotation.set(0, 0, 2.2 - s * 0.55); h.legL.rotation.x = Math.max(0, s) * -0.8; h.legR.rotation.x = Math.max(0, -s) * -0.8; h.hips.rotation.z = s * 0.12; }
    else if (style === 1) { h.root.position.x += s * 0.45; h.hips.rotation.z = -s * 0.17; h.armL.rotation.set(-1.3, 0, 0.35 + s * 0.6); h.armR.rotation.set(-1.3, 0, -0.35 + s * 0.6); h.legL.rotation.z = -Math.max(0, -s) * 0.3; h.legR.rotation.z = Math.max(0, s) * 0.3; }
    else if (style === 2) { h.hips.rotation.y = s * 0.5; h.armL.rotation.set(s * 1.0, 0, -0.75); h.armR.rotation.set(-s * 1.0, 0, 0.75); h.legL.rotation.x = s * 0.3; h.legR.rotation.x = -s * 0.3; }
    else { const u = Math.floor(q / Math.PI) % 2 === 0; h.armR.rotation.set(0, 0, u ? 2.6 : 0.5); h.armL.rotation.set(0, 0, u ? -0.7 : -1.1); h.hips.rotation.z = u ? -0.12 : 0.1; h.legL.rotation.z = -0.16; h.legR.rotation.z = 0.16; h.hips.rotation.y = s * 0.12; }
    h.root.position.y += b * 0.34; h.head.rotation.set(c * c * 0.12, 0, -h.hips.rotation.z * 0.9); this.squash(n, 0.94 + b * 0.1); h.root.userData.speed = 0.7;
  }
  shiver(n: Name, a = 0.03) { const h = this.hero(n); h.root.position.x += Math.sin(this.f * 2.1) * a; h.armL.rotation.z += Math.sin(this.f * 2.4) * a * 2; h.armR.rotation.z += Math.cos(this.f * 2.4) * a * 2; }
  nod(n: Name, a: number, times = 2) { const t = this.f - a; if (t >= 0 && t < times * 9) this.hero(n).head.rotation.x += Math.sin((t / 9) * Math.PI) ** 2 * 0.32; }
  no(n: Name, a: number, times = 2) { const t = this.f - a; if (t >= 0 && t < times * 10) this.hero(n).head.rotation.y += Math.sin((t / 10) * Math.PI * 2) * 0.42; }

  // ---- moves with a start
  /** walks (or runs) from one spot to another between frames a and b, feet matched to the ground, then stands */
  go(n: Name, from: [number, number], to: [number, number], a: number, b: number, o: { run?: boolean; scared?: boolean; y?: number; end?: number } = {}) {
    const q = ease(this.f, a, b), dx = to[0] - from[0], dz = to[1] - from[1], d = Math.hypot(dx, dz), dir = Math.atan2(dx, dz), sp = this.f <= a || this.f >= b ? 0 : Math.min(1, Math.sin(lin(this.f, a, b) * Math.PI) * 2.2);
    const turn = 1 - ease(this.f, b - 6, b + 4), h = this.put(n, from[0] + dx * q, o.y ?? 0, from[1] + dz * q, mix(o.end ?? 0, dir, turn));
    if (sp > 0) { if (o.run) this.run(n, o.scared); else this.walk(n, sp, q * d * 0.95 + seed(n)); } if (o.run) { this.puff(a + 1, from[0], 0, from[1], 0.6); const s = this.f - b; if (s >= 0 && s < 12) { h.hips.rotation.x = -0.28 * (1 - s / 12); this.puff(b, to[0], 0, to[1] + 0.4, 0.5); } } return h;
  }
  /** crouch, leap, stretch, land flat, dust. up = height, by = distance to travel [x, z] */
  jump(n: Name, a: number, up = 2.4, len = 16, by: [number, number] = [0, 0]) {
    const h = this.hero(n), t = this.f - a, c = 6; if (t < 0) return; if (t < c) { const q = Math.sin(((t + 1) / c) * Math.PI * 0.5); this.squash(n, 1 - 0.2 * q); h.armL.rotation.x = h.armR.rotation.x = 0.8 * q; h.hips.rotation.x += 0.12 * q; return; }
    const q = Math.min(1, (t - c) / len); h.root.position.x += by[0] * q; h.root.position.z += by[1] * q; const land = t - c - len;
    if (land < 0) { h.root.position.y += 4 * up * q * (1 - q); this.squash(n, 1.16 - 0.16 * Math.sin(q * Math.PI)); h.armL.rotation.z = -2.7 * Math.sin(q * 2.6 + 0.4); h.armR.rotation.z = 2.7 * Math.sin(q * 2.6 + 0.4); h.legL.rotation.x = -0.5 * Math.sin(q * Math.PI); h.legR.rotation.x = 0.35 * Math.sin(q * Math.PI); h.root.userData.speed = 1; }
    else { this.squash(n, 1 - 0.24 * Math.exp(-land * 0.28) * Math.cos(land * 0.75)); this.puff(a + c + len, h.root.position.x, 0, h.root.position.z + 0.5, 0.8); }
  }
  /** the big fright: ducks, shoots up with flying arms, then trembles */
  shock(n: Name, a: number, back = 0.5) { const h = this.hero(n), t = this.f - a; if (t < 0) return; if (t < 3) { this.squash(n, 0.86); return; } const s = spring(t - 3, 0.42), hop = t < 13 ? Math.sin(((t - 3) / 10) * Math.PI) : 0; h.root.position.y += hop * 0.9; h.root.position.z -= back * s; this.squash(n, 1 + 0.17 * Math.exp(-(t - 3) * 0.2) * Math.cos((t - 3) * 0.6)); h.armL.rotation.set(-0.35, 0, -1.55 * s); h.armR.rotation.set(-0.35, 0, 1.55 * s); h.head.position.y = 4 + 0.3 * Math.exp(-(t - 3) * 0.16); h.hips.rotation.x -= 0.12 * s; if (t > 14) this.shiver(n, 0.025); }
  /** trips and lands flat on the face */
  trip(n: Name, a: number) { const h = this.hero(n), t = this.f - a; if (t < 0) return; const q = Math.min(1, (t / 11) ** 2), b = t > 11 ? Math.exp(-(t - 11) * 0.3) * Math.abs(Math.sin((t - 11) * 0.55)) : 0; h.root.rotation.x = 1.5 * q - b * 0.22; h.root.position.y += 0.55 * q + Math.sin(Math.min(1, t / 11) * Math.PI) * 0.8; h.armL.rotation.set(0, 0, -2.6 * q - Math.sin(t * 0.9) * 0.4 * (1 - q)); h.armR.rotation.set(0, 0, 2.6 * q + Math.sin(t * 0.9) * 0.4 * (1 - q)); h.legL.rotation.x = b * 0.9; this.puff(a + 11, h.root.position.x, 0, h.root.position.z + 3, 1.1); }
  /** turns on the spot from angle r0 to r1 with a small hop */
  turn(n: Name, a: number, r0: number, r1: number, len = 9) { const h = this.hero(n), q = ease(this.f, a, a + len); h.root.rotation.y = mix(r0, r1, q); h.root.position.y += Math.sin(q * Math.PI) * 0.28; h.head.rotation.y += (r1 - r0) * 0.25 * Math.sin(Math.min(1, q * 1.4) * Math.PI); }
  /** pops into being with a bounce at frame a */
  appear(n: Name, a: number) { const h = this.hero(n), t = this.f - a; if (t < 0) { h.root.visible = false; return; } const s = Math.max(0.05, spring(t + 1, 0.5)); h.root.scale.multiplyScalar(s); this.puff(a, h.root.position.x, 0, h.root.position.z + 0.5, 0.8); }

  /** capes, tails and keys trail behind the body; runs after every pose */
  protected loose() { for (const h of Object.values(this.cast)) for (const o of (h.root.userData.loose ?? []) as THREE.Object3D[]) { if (!h.root.visible) continue; const r = o.userData.r as THREE.Euler, v = h.root.userData.speed as number, q = this.f * (0.12 + v * 0.45), up = Math.max(0, h.root.position.y) * 0.12; if (o.name === "cape") o.rotation.set(r.x + 0.06 + v * 0.55 + Math.min(0.5, up) + Math.sin(q) * (0.05 + v * 0.13), r.y, r.z + Math.sin(q * 0.7) * 0.05); if (o.name === "tail") o.rotation.set(r.x - v * 0.2, r.y + Math.sin(q * 1.1) * (0.22 + v * 0.3), r.z); if (o.name === "key") o.rotation.set(r.x, r.y, r.z + this.f * (0.06 + v * 0.2)); } }
}

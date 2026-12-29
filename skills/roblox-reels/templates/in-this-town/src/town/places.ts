// Extra places for the locked "In this town" style. One Stage holds them all; show(name) swaps set, light and sky.
// Rooms are open towards +z (the camera side). Every place gives marks for two actors and a tested camera.
import * as THREE from "three";
import { box, toon, sign, canvasTex, ink, rng, INK } from "./kit";
import { buildTown, bake, cyl, ball } from "./world";

export type V = [number, number, number];
export type PlaceName = "square" | "night" | "bakery" | "classroom" | "bus" | "beach" | "park" | "market" | "bedroom" | "dusk" | "aisle9" | "parknight" | "beachnight";
type Mood = { top: string; hor: string; hemi: [string, string, number]; sun: [string, number]; dir: V; fog: [number, number]; glow: number };
const DAY: Mood = { top: "#2f86e0", hor: "#c4e2f8", hemi: ["#e6f3ff", "#c4b08c", 1.35], sun: ["#fff3dc", 2.5], dir: [20, 52, 36], fog: [110, 420], glow: 0.35 };
const NIGHT: Mood = { top: "#0b1440", hor: "#3a4a92", hemi: ["#a3b2f5", "#54508a", 1.55], sun: ["#ffe6bd", 1.5], dir: [-16, 40, 44], fog: [70, 300], glow: 1.5 };
const ROOM: Mood = { ...DAY, hemi: ["#fff6e6", "#d8b890", 1.6], sun: ["#fff0d2", 2.0], dir: [14, 40, 44] };
export type Place = { mood: Mood; a: V; b: V; cam: { p: V; l: V; fov: number }; note: string };
export const PLACES: Record<PlaceName, Place> = {
  square: { mood: DAY, a: [-1.4, 0, 6], b: [1.6, 0, 6], cam: { p: [0.6, 5, 21], l: [0, 5.4, 6], fov: 52 }, note: "Town square, day" },
  night: { mood: NIGHT, a: [-1.5, 0, 6], b: [1.7, 0, 6], cam: { p: [0.8, 4.4, 21.5], l: [0, 6, 5], fov: 54 }, note: "Town square, night" },
  bakery: { mood: ROOM, a: [-1.5, 0, 3.6], b: [1.7, 0, -2.6], cam: { p: [-1.4, 5.8, 17], l: [0.1, 4.8, -1], fov: 52 }, note: "Inside the bakery" },
  classroom: { mood: ROOM, a: [1.7, 0, -3.6], b: [-1.9, 0, 3.0], cam: { p: [0.4, 6.8, 18], l: [0, 4.6, -2], fov: 52 }, note: "Classroom" },
  bus: { mood: DAY, a: [-1.75, 0.6, 1.4], b: [1.75, 0.6, 1.4], cam: { p: [0, 5.6, 16], l: [0, 4.6, -2], fov: 56 }, note: "Inside the school bus" },
  beach: { mood: { ...DAY, top: "#1f9be8", hor: "#d4f1fb", sun: ["#fff0c8", 2.8] }, a: [-1.6, 0, 5], b: [1.7, 0, 5.4], cam: { p: [0.4, 5, 22], l: [0, 5.2, 4], fov: 54 }, note: "Beach" },
  park: { mood: DAY, a: [-1.7, 0, 6.4], b: [1.7, 0, 6], cam: { p: [0.6, 5, 23], l: [0, 5.2, 4], fov: 54 }, note: "Playground" },
  market: { mood: ROOM, a: [-1.4, 0, 4], b: [1.7, 0, 3], cam: { p: [0.2, 5.4, 19], l: [0, 4.8, -2], fov: 52 }, note: "Supermarket" },
  bedroom: { mood: { ...NIGHT, hemi: ["#b9c2ff", "#6a5580", 1.25], sun: ["#ffd9a0", 1.1], dir: [10, 30, 40] }, a: [-0.4, 0, 3.2], b: [2.4, 0, 4.2], cam: { p: [0.6, 5.6, 19], l: [0.1, 4.7, -1], fov: 52 }, note: "Hero's bedroom, night" },
  dusk: { mood: { ...DAY, top: "#e0688a", hor: "#ffd98f", hemi: ["#ffe3bd", "#d08a78", 1.45], sun: ["#ffc277", 2.6], dir: [-26, 34, 34], fog: [90, 420], glow: 0.6 }, a: [-1.6, 0, 5], b: [1.7, 0, 5.4], cam: { p: [0.4, 5, 22], l: [0, 5.2, 4], fov: 54 }, note: "Beach, golden evening" },
  parknight: { mood: NIGHT, a: [-1.7, 0, 6.4], b: [1.7, 0, 6], cam: { p: [0.6, 5, 23], l: [0, 5.2, 4], fov: 54 }, note: "Playground, night" },
  beachnight: { mood: NIGHT, a: [-1.6, 0, 5], b: [1.7, 0, 5.4], cam: { p: [0.4, 5, 22], l: [0, 5.2, 4], fov: 54 }, note: "Beach, night" },
  aisle9: { mood: { ...NIGHT, top: "#1a1040", hor: "#3a2170", hemi: ["#cdb8ff", "#7a5a90", 1.5], sun: ["#ffd9a0", 1.3], dir: [6, 40, 40], fog: [26, 74], glow: 1 }, a: [-1.4, 0, 5], b: [1.6, 0, 5], cam: { p: [0.2, 5, 20], l: [0, 5.6, 0], fov: 56 }, note: "Aisle nine: lost memories" },
};

const tiles = (a: string, b: string, n = 8) => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 128, y * 128, 128, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };
const planks = (base: string, line: string, n = 5) => { const t = canvasTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = line; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.strokeRect(i * 64, -5, 64, 270); g.beginPath(); g.moveTo(i * 64, 60 + i * 47); g.lineTo(i * 64 + 64, 60 + i * 47); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };
const gm = () => (toon("#fff") as THREE.MeshToonMaterial).gradientMap;
const floor = (g: THREE.Object3D, w: number, d: number, map: THREE.Texture, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map, gradientMap: gm() })); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; g.add(m); };
const orb = (g: THREE.Object3D, r: number, c: string, x: number, y: number, z: number, sy = 1, em = 0) => { const m = new THREE.Mesh(ball, toon(c, em)); m.scale.set(r, r * sy, r); m.position.set(x, y, z); m.castShadow = true; const o = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); o.scale.set(1 + 0.045 / r, 1 + 0.045 / (r * sy), 1 + 0.045 / r); m.add(o); g.add(m); return m; };
/** three walls + ceiling, open to the camera; the ceiling lets the sun through */
const room = (g: THREE.Object3D, w: number, d: number, h: number, wall: string, trim: string, ceil: string) => {
  box(g, w, h, 0.4, wall, 0, h / 2, -d / 2, false).castShadow = false; for (const s of [-1, 1]) { const m = box(g, 0.4, h, d + 24, wall, (s * w) / 2, h / 2, 12, false); m.castShadow = false; box(g, 0.15, 0.7, d + 24, trim, s * (w / 2 - 0.25), 0.35, 12, 0.03); }
  box(g, w, 0.7, 0.15, trim, 0, 0.35, -d / 2 + 0.25, 0.03); const c = box(g, w, 0.4, d + 24, toon(ceil, 0.42), 0, h, 12, false); c.castShadow = false;
};
const lampHang = (g: THREE.Object3D, x: number, y: number, z: number, top: number, c: string) => { box(g, 0.07, top - y, 0.07, INK, x, (top + y) / 2, z, false); cyl(g, 0.25, 0.85, 0.7, c, x, y, z, 20, 0.05); orb(g, 0.34, "#fff2c0", x, y - 0.4, z, 1, 0.9); };
const windowOn = (g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, sky: string, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); box(q, w + 0.5, h + 0.5, 0.2, "#ffffff", 0, 0, 0); box(q, w, h, 0.1, toon(sky, 0.55), 0, 0, 0.1, false); box(q, 0.16, h, 0.12, "#ffffff", 0, 0, 0.14, false); box(q, w, 0.16, 0.12, "#ffffff", 0, 0, 0.14, false); return q; };

const build: Record<Exclude<PlaceName, "square" | "night" | "parknight" | "beachnight">, (g: THREE.Group) => void> = {
  bakery: (g) => {
    floor(g, 24, 34, tiles("#fff1d8", "#f2b98a", 7), 7); room(g, 20, 16, 12, "#ffdf9e", "#c9703a", "#fff3dc");
    const loaf = (x: number, y: number, z: number, i: number) => { const c = ["#d98f45", "#e8ab5c", "#b96f32"][i % 3]; if (i % 4 === 3) orb(g, 0.46, c, x, y + 0.4, z, 0.8); else box(g, 1.0, 0.55, 0.65, c, x, y + 0.32, z, 0.04); };
    for (let r = 0; r < 3; r++) { box(g, 11, 0.25, 1.3, "#a8643a", 0, 3.9 + r * 1.75, -7, 0.05); for (let i = 0; i < 8; i++) loaf(-4.7 + i * 1.35, 4.0 + r * 1.75, -6.9, i + r); }
    sign(g, "FRESH BREAD", "#b5371c", "#fff3d6", 7.4, 1.5, 0, 10.4, -7.5, 0, 72);
    // counter, glass case, cakes, till
    box(g, 12, 2.6, 1.8, "#e8573f", 1.5, 1.3, -0.6); box(g, 12.4, 0.3, 2.1, "#fff3d6", 1.5, 2.75, -0.6);
    for (let i = 0; i < 6; i++) box(g, 1.1, 1.7, 0.12, i % 2 ? "#fff3d6" : "#ffc21f", -3.2 + i * 1.9, 1.35, 0.36, 0.03);
    for (const [x, c] of [[-3.2, "#ff9cc0"], [5.2, "#7a4a2a"]] as [number, string][]) { cyl(g, 0.8, 0.8, 0.12, "#ffffff", x, 2.98, -0.4, 22, 0.03); cyl(g, 0.62, 0.62, 0.8, c, x, 3.45, -0.4, 22, 0.045); for (let k = 0; k < 5; k++) orb(g, 0.13, "#f0333f", x + Math.cos(k * 1.26) * 0.4, 3.95, -0.4 + Math.sin(k * 1.26) * 0.4); }
    box(g, 1.4, 0.9, 1.0, "#5fc0c0", 3.6, 3.35, -0.6); box(g, 1.1, 0.5, 0.15, "#223344", 3.6, 3.95, -0.75, 0.03);
    // oven
    box(g, 3.4, 5.2, 2.4, "#8f959e", -8, 2.6, -5.4); box(g, 2.3, 1.7, 0.2, toon("#ff9636", 0.8), -8, 3.2, -4.15); box(g, 2.5, 0.2, 0.3, "#3b3b46", -8, 4.4, -4.1, 0.03);
    for (const x of [-4.6, 4.6]) lampHang(g, x, 9.0, 1.5, 12, "#e8573f"); for (let i = 0; i < 3; i++) { cyl(g, 0.9, 0.75, 1.9, "#d9b98a", 8.3, 0.95, 3.5 - i * 2.2, 18, 0.05); }
  },
  classroom: (g) => {
    floor(g, 26, 36, planks("#e0a765", "#b87c40", 5), 7); room(g, 22, 18, 12, "#bfe6d2", "#4f9e80", "#f4fbf6");
    box(g, 12, 5, 0.3, "#8a5a33", 0, 6.2, -8.6); const bd = new THREE.Mesh(new THREE.PlaneGeometry(11.3, 4.4), new THREE.MeshBasicMaterial({ map: canvasTex(1130, 440, (c) => { c.fillStyle = "#2b5a42"; c.fillRect(0, 0, 1130, 440); c.fillStyle = "#ffffff"; c.font = '400 120px "Luckiest Guy"'; c.textAlign = "center"; c.fillText("TODAY'S RULE", 565, 170); c.strokeStyle = "#ffe07a"; c.lineWidth = 9; c.beginPath(); c.moveTo(210, 215); c.lineTo(920, 205); c.stroke(); c.setLineDash([30, 22]); c.strokeStyle = "#ffffff"; c.lineWidth = 7; c.strokeRect(190, 260, 750, 130); }) })); bd.position.set(0, 6.2, -8.42); g.add(bd); box(g, 12, 0.2, 0.6, "#8a5a33", 0, 3.6, -8.3, 0.04);
    box(g, 4.4, 0.3, 2, "#a8643a", -4.6, 2.5, -5.2); for (const x of [-6.5, -2.7]) box(g, 0.3, 2.4, 1.6, "#8a5033", x, 1.2, -5.2, 0.04); orb(g, 0.36, "#f0333f", -5.6, 3.0, -5); for (let i = 0; i < 3; i++) box(g, 1.3, 0.26, 0.9, ["#38b6ff", "#ffc21f", "#b57bff"][i], -3.7, 2.8 + i * 0.27, -5.2, 0.03);
    for (const [x, z] of [[-5, 3.2], [5, 3.2], [5, -0.6], [-5.6, -0.8]]) { box(g, 2.8, 0.25, 1.7, "#ffcf7a", x, 2.35, z); for (const s of [-1.2, 1.2]) box(g, 0.18, 2.3, 1.4, "#5b6b8c", x + s, 1.15, z, 0.03); box(g, 1.7, 0.2, 1.4, "#38b6ff", x, 1.35, z + 1.9); box(g, 1.7, 1.5, 0.2, "#38b6ff", x, 2.4, z + 2.6); box(g, 0.2, 1.3, 1.2, "#5b6b8c", x, 0.65, z + 1.9, 0.03); box(g, 0.9, 0.1, 0.7, "#ffffff", x - 0.4, 2.53, z, 0.025); }
    windowOn(g, -10.75, 6.4, -2, 4, 4, "#8fd3ff", Math.PI / 2); windowOn(g, -10.75, 6.4, 4.5, 4, 4, "#8fd3ff", Math.PI / 2);
    ["#ff5a5f", "#ffc21f", "#38b6ff", "#5fd068", "#b57bff"].forEach((c, i) => { const p = box(g, 0.1, 1.5, 1.2, c, 10.72, 5.4 + (i % 2) * 1.9, -5.5 + i * 1.7, 0.03); p.rotation.x = (i % 2 ? 1 : -1) * 0.06; });
    cyl(g, 0.12, 0.5, 1.2, "#8a5a33", 8.6, 3.2, -6.6, 14, 0.03); box(g, 2.4, 2.6, 1.6, "#a8643a", 8.6, 1.3, -6.6); orb(g, 0.8, "#38b6ff", 8.6, 4.4, -6.6); box(g, 1.1, 0.4, 0.3, "#5fd068", 8.5, 4.6, -5.95, false);
    const ck = cyl(g, 0.8, 0.8, 0.2, "#ffffff", 0, 10.3, -8.6, 24, 0.07); ck.rotation.x = Math.PI / 2; box(g, 0.08, 0.5, 0.06, INK, 0, 10.5, -8.42, false); box(g, 0.4, 0.08, 0.06, INK, 0.2, 10.3, -8.42, false);
  },
  bus: (g) => {
    floor(g, 9.4, 34, planks("#5b6b8c", "#46546f", 3), 6); const Y = "#ffc21f", YS = toon(Y, 0.05), DK = toon("#2b2b33", 0.05);
    for (const s of [-1, 1]) { const x = s * 4.6; box(g, 0.35, 3.2, 34, YS, x, 1.6, 6, false).castShadow = false; box(g, 0.35, 1.5, 34, YS, x, 7.9, 6, false).castShadow = false; for (let i = 0; i < 8; i++) box(g, 0.4, 4, 0.4, DK, x, 5.2, -9 + i * 3.6, 0.03).castShadow = false; box(g, 0.42, 0.18, 34, DK, x, 3.25, 6, false).castShadow = false; }
    box(g, 9.6, 0.4, 34, toon("#fff3d6", 0.42), 0, 8.7, 6, false).castShadow = false; for (const s of [-1, 1]) box(g, 0.12, 0.12, 30, toon("#c9ccd4", 0.05), s * 1.5, 7.9, 5, 0.03).castShadow = false;
    // front: windscreen frame, dash, driver's seat, wheel
    box(g, 9.4, 3.0, 0.4, Y, 0, 1.5, -10.4, 0.05); box(g, 9.4, 1.6, 0.4, Y, 0, 7.8, -10.4, 0.05); box(g, 0.35, 4, 0.4, "#2b2b33", 0, 5, -10.4, 0.03); sign(g, "SCHOOL BUS", "#2b2b33", Y, 5, 1.0, 0, 7.8, -10.1, 0, 76);
    box(g, 9, 0.9, 1.2, "#2b2b33", 0, 2.9, -9.6); const wh = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 10, 26), toon("#1a1a22")); wh.position.set(-2.6, 3.9, -8.6); wh.rotation.x = -0.5; g.add(wh); box(g, 2.2, 3.6, 0.6, "#3f77b5", -2.6, 2.6, -6.6);
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { const x = s * 3.1, z = -2.4 + r * 4.4; if (r === 1) { box(g, 2.5, 0.7, 1.9, "#3fae7a", x, 1.6, z - 1.6); box(g, 2.5, 3.0, 0.5, "#3fae7a", x, 3.0, z - 2.7); } else if (r === 0) { box(g, 2.5, 0.7, 1.9, "#3fae7a", x, 1.6, z); box(g, 2.5, 3.0, 0.5, "#3fae7a", x, 3.0, z + 1.0 - 2.2); } }
    // street outside
    const grass = box(g, 260, 0.2, 200, "#7cc25a", 0, -1.6, -40, false); grass.castShadow = false; box(g, 9, 0.22, 120, "#6b7384", 0, -1.55, -72, false); for (let i = 0; i < 8; i++) box(g, 0.5, 0.24, 4, "#ffffff", 0, -1.52, -20 - i * 9, false);
    const r = rng(5); for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, x = s * (14 + r() * 16), z = 6 - i * 5; if (i % 3) { box(g, 1, 4, 1, "#7a5233", x, 1, z); box(g, 5, 4.4, 5, "#5f9e3d", x, 5, z, 0.08); } else { box(g, 9, 10, 8, ["#f7a98a", "#a8dcc0", "#ffd9a0"][(i / 3) % 3 | 0], x + s * 6, 3.5, z, 0.08); box(g, 9.8, 1.4, 8.8, "#4f6fae", x + s * 6, 9.2, z, 0.08); } }
  },
  beach: (g) => {
    const sand = canvasTex(256, 256, (c) => { c.fillStyle = "#ffe2a0"; c.fillRect(0, 0, 256, 256); const r = rng(3); for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? "#f2cd80" : "#fff0c4"; c.beginPath(); c.arc(r() * 256, r() * 256, 2 + r() * 3, 0, 7); c.fill(); } }); sand.wrapS = sand.wrapT = THREE.RepeatWrapping; sand.repeat.set(16, 8); floor(g, 200, 60, sand, 18);
    const sea = (d: number, z: number, y: number, c: string) => { const m = box(g, 700, 0.2, d, toon(c, 0.15), 0, y, z, false); m.castShadow = false; }; sea(400, -212, -0.05, "#2fa8e8"); sea(9, -13.5, 0.0, "#63cdf2"); sea(1.6, -9.4, 0.04, "#ffffff"); sea(0.7, -16, 0.1, "#dff6ff"); sea(0.7, -26, 0.06, "#9fe0f7");
    const palm = (x: number, z: number, h: number, lean: number) => { for (let i = 0; i < 7; i++) { const k = i / 6; const t = box(g, 0.85 - k * 0.3, h / 6.4, 0.85 - k * 0.3, i % 2 ? "#a8743f" : "#8f5f33", x + lean * k * k, (i + 0.5) * (h / 7), z, 0.05); t.rotation.z = -lean * 0.06 * k; } const tx = x + lean, ty = h + 0.1; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, q = new THREE.Group(); q.position.set(tx, ty, z); q.rotation.y = a; g.add(q); const l1 = box(q, 2.6, 0.22, 0.95, "#4fae4a", 1.2, 0.25, 0, 0.05); l1.rotation.z = 0.12; const l2 = box(q, 2.2, 0.2, 0.75, "#5fc25a", 3.2, -0.25, 0, 0.05); l2.rotation.z = -0.5; } for (const a of [0.5, 2.4, 4.4]) orb(g, 0.42, "#7a4a2a", tx + Math.cos(a) * 0.6, ty - 0.4, z + Math.sin(a) * 0.6); };
    palm(-5.6, -1, 10.5, 1.4); palm(8.6, -4, 9, -1.6); palm(13, 3, 8, 1);
    // umbrella, towel, sandcastle, ball, lifeguard hut
    box(g, 0.2, 6, 0.2, "#ffffff", 5.4, 3, 1.2, 0.035); for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(new THREE.ConeGeometry(3, 1.5, 3, 1, false, (i / 8) * 6.283, 6.283 / 8), toon(i % 2 ? "#ffffff" : "#ff5a5f")); (w.material as THREE.Material).side = THREE.DoubleSide; w.position.set(5.4, 6.3, 1.2); w.castShadow = true; g.add(w); }
    box(g, 2.2, 0.08, 4.2, "#38b6ff", 5.4, 0.06, 3.2, 0.03); for (let i = 0; i < 3; i++) box(g, 2.2, 0.09, 0.4, "#ffffff", 5.4, 0.07, 2 + i * 1.2, false);
    box(g, 2.2, 0.9, 1.8, "#efc777", -5, 0.45, 5.6); for (const [x, z] of [[-6, 4.9], [-4, 4.9], [-6, 6.3], [-4, 6.3]]) { cyl(g, 0.38, 0.42, 1.6, "#f5d48a", x, 0.8, z, 14, 0.04); const k = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.6, 14), toon("#e8b85f")); k.position.set(x, 1.9, z); ink(k, 0.92, 0.6, 0.92, 0.035); g.add(k); } box(g, 0.05, 1, 0.05, INK, -5, 1.4, 5.6, false); box(g, 0.6, 0.35, 0.04, "#f0333f", -4.7, 1.75, 5.6, 0.02);
    orb(g, 0.75, "#ffc21f", 3.6, 0.75, 8);
    for (const x of [-14.2, -10.4]) for (const z of [-7, -4]) box(g, 0.3, 4, 0.3, "#ffffff", x, 2, z, 0.04); box(g, 5, 0.3, 4.4, "#ffffff", -12.3, 4, -5.5); box(g, 4, 3, 3.4, "#ff5a5f", -12.3, 5.6, -5.7); box(g, 4.8, 0.5, 4.2, "#ffffff", -12.3, 7.3, -5.6);
    box(g, 5, 1.2, 2, "#ffffff", 9, 0.5, -48, 0.08); box(g, 0.25, 9, 0.25, "#7a5233", 9, 5, -48, 0.05); const s = new THREE.Mesh(new THREE.ConeGeometry(3, 7, 3), toon("#ff9636")); s.position.set(9.6, 5.6, -48); s.scale.z = 0.15; ink(s, 6, 7, 6, 0.08); g.add(s);
  },
  park: (g) => {
    floor(g, 240, 200, (() => { const t = canvasTex(256, 256, (c) => { c.fillStyle = "#86cf5e"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#79c152"; c.fillRect(0, 0, 128, 256); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 1); return t; })(), -30);
    box(g, 6, 0.1, 60, "#f0d9a8", 0, 0.02, 4, false).castShadow = false; box(g, 15, 0.14, 11, "#ffd98a", 0.5, 0.04, -6, 0.05).castShadow = false;
    // slide tower
    for (const x of [3.6, 6.8]) for (const z of [-8.6, -5.4]) box(g, 0.35, 9.4, 0.35, "#f0333f", x, 4.7, z); box(g, 3.8, 0.3, 3.8, "#ffc21f", 5.2, 5, -7); const rf = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.2, 4), toon("#38b6ff")); rf.rotation.y = Math.PI / 4; rf.position.set(5.2, 10.4, -7); rf.castShadow = true; ink(rf, 4.6, 2.2, 4.6, 0.06); g.add(rf);
    const sl = box(g, 2, 0.25, 7.2, "#ff9636", 5.2, 2.75, -2.4); sl.rotation.x = 0.72; for (const x of [4.15, 6.25]) { const e = box(g, 0.2, 0.7, 7.2, "#ffc21f", x, 2.95, -2.4, 0.04); e.rotation.x = 0.72; } for (let i = 0; i < 5; i++) box(g, 0.25, 0.22, 2, "#ffffff", 7.2, 0.9 + i * 0.9, -7, 0.03);
    // swings
    for (const x of [-9.4, -2.6]) for (const s of [-1, 1]) { const p = box(g, 0.32, 8.4, 0.32, "#38b6ff", x, 4, -7 + s * 1.3); p.rotation.x = -s * 0.32; } box(g, 7.4, 0.36, 0.36, "#38b6ff", -6, 7.9, -7);
    for (const [x, a] of [[-7.6, 0.25], [-4.4, -0.3]]) { const q = new THREE.Group(); q.position.set(x, 7.8, -7); q.rotation.x = a; g.add(q); for (const s of [-0.7, 0.7]) box(q, 0.07, 5.4, 0.07, "#3b3b46", s, -2.7, 0, false); box(q, 1.9, 0.2, 0.8, "#f0333f", 0, -5.4, 0, 0.04); }
    // seesaw, trees, fence, pond
    const b = box(g, 7, 0.3, 0.9, "#b57bff", -7.6, 1.25, 1.2); b.rotation.z = 0.2; b.rotation.y = 0.3; box(g, 0.8, 1.2, 0.9, "#5b6b8c", -7.6, 0.6, 1.2);
    const r = rng(8); for (let i = 0; i < 22; i++) { const x = -34 + i * 3.3 + r() * 2, z = -19 - r() * 14, s = 1.2 + r() * 0.8; box(g, 0.9 * s, 3.4 * s, 0.9 * s, "#7a5233", x, 1.7 * s, z); box(g, 3.8 * s, 2.8 * s, 3.8 * s, ["#5f9e3d", "#4f9048", "#7ab84a"][i % 3], x, 4.4 * s, z, 0.07); box(g, 2.4 * s, 1.8 * s, 2.4 * s, ["#6fb048", "#5fa552", "#8cc858"][i % 3], x, 6.5 * s, z, 0.07); }
    for (let i = 0; i < 17; i++) { box(g, 0.35, 2, 0.25, "#ffffff", -24 + i * 3, 1, -14, 0.04); if (i) box(g, 3, 0.3, 0.14, "#ffffff", -25.5 + i * 3, 1.4, -14, 0.03); } for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 34, z = r() * 14 - 1; if (Math.abs(x) < 4) continue; box(g, 0.35, 0.35, 0.35, ["#ff5a5f", "#ffffff", "#ffc21f", "#ff8fc7"][i % 4], x, 0.2, z, 0.03); }
  },
  market: (g) => {
    floor(g, 26, 40, tiles("#f4f7fb", "#cfe3f2", 8), 5); room(g, 22, 26, 13, "#e6f4ff", "#3f77b5", "#ffffff");
    const cols = ["#ff5a5f", "#ffc21f", "#38b6ff", "#5fd068", "#b57bff", "#ff9636", "#ff8fc7"], r = rng(4);
    const shelf = (x: number, z: number, len: number, ry: number) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); box(q, len, 7.2, 0.3, "#c9d3de", 0, 3.6, -0.8); for (let l = 0; l < 4; l++) { box(q, len, 0.2, 1.7, "#ffffff", 0, 0.5 + l * 1.75, 0, 0.04); let p = -len / 2 + 0.6, i = l * 3 + Math.floor(r() * 5); while (p < len / 2 - 0.4) { const c = cols[i % 7], k = (i >> 1) % 3; if (k === 0) box(q, 0.75, 1.15, 0.6, c, p, 1.2 + l * 1.75, 0.2, 0.035); else if (k === 1) cyl(q, 0.34, 0.34, 0.9, c, p, 1.06 + l * 1.75, 0.2, 14, 0.035); else orb(q, 0.4, c, p, 1.0 + l * 1.75, 0.2); p += 0.95; i++; } } };
    shelf(0, -11.6, 14, 0); shelf(-8.4, -3, 15, Math.PI / 2); shelf(8.4, -3, 15, -Math.PI / 2);
    sign(g, "SNACKS", "#d0307a", "#ffffff", 6, 1.7, 0, 10.2, -7, 0, 96); for (const x of [-2.4, 2.4]) box(g, 0.07, 2, 0.07, INK, x, 12, -7, false); for (const z of [-4, 3]) for (const x of [-3.6, 3.6]) { const l = box(g, 0.7, 0.2, 4, toon("#ffffff", 0.9), x, 12.6, z, 0.04); l.castShadow = false; }
    // fruit stand, trolley
    box(g, 4.4, 2.2, 2.4, "#a8743f", -5.2, 1.1, 1.4); for (let i = 0; i < 15; i++) orb(g, 0.38, i % 5 < 2 ? "#f0333f" : i % 5 < 4 ? "#ff9636" : "#7ed05a", -6.8 + (i % 5) * 0.8, 2.5 + (i > 9 ? 0.4 : 0), 2.1 - Math.floor((i % 10) / 5) * 0.8);
    const t = new THREE.Group(); t.position.set(5.0, 0, 3.6); t.rotation.y = -0.5; g.add(t); for (let i = 0; i < 6; i++) { box(t, 2.4, 0.08, 0.08, "#8f959e", 0, 1.6 + i * 0.3, 1.5, 0.02); for (const s of [-1.2, 1.2]) box(t, 0.08, 0.08, 3, "#8f959e", s, 1.6 + i * 0.3, 0, 0.02); } box(t, 2.4, 0.12, 3, "#8f959e", 0, 1.5, 0, 0.03); box(t, 2.6, 0.18, 0.18, "#f0333f", 0, 3.6, -1.8, 0.03); for (const x of [-1, 1]) for (const z of [-1.2, 1.2]) { box(t, 0.1, 1.2, 0.1, "#8f959e", x, 0.9, z, false); orb(t, 0.24, "#2b2b33", x, 0.24, z); } box(t, 0.9, 1.3, 0.7, "#ffc21f", -0.4, 2.3, 0.4, 0.035); box(t, 0.8, 1, 0.8, "#38b6ff", 0.6, 2.1, -0.5, 0.035);
  },
  dusk: (g) => { build.beach(g); const s = new THREE.Mesh(new THREE.CircleGeometry(26, 40), new THREE.MeshBasicMaterial({ color: "#fff0b0", fog: false })); s.position.set(-34, 22, -330); g.add(s); const p = box(g, 26, 0.24, 300, toon("#ffe08a", 0.5), -26, 0.03, -170, false); p.castShadow = false; },
  aisle9: (g) => {
    floor(g, 16, 70, tiles("#4a3580", "#3a2868", 9), -12); const D = "#5a3f98", r = rng(9), glow = ["#ffd86b", "#ffb45a", "#7fe9dc", "#ff9cc8", "#a9b8ff", "#ffe9a0"];
    for (const s of [-1, 1]) { box(g, 0.3, 15, 70, "#33205f", s * 6.6, 7.5, -12, false).castShadow = false;
      for (let l = 0; l < 6; l++) { const y = 0.5 + l * 2.2; box(g, 1.9, 0.22, 50, D, s * 5.5, y, -15, 0.05).castShadow = false; for (let i = 0; i < 26; i++) { const h = 0.95 + r() * 0.45, c = glow[Math.floor(r() * 6)], z = 8.6 - i * 1.85 + (r() - 0.5) * 0.3; if (r() < 0.06) continue; cyl(g, 0.5, 0.5, h, toon(c, 0.75), s * 5.25, y + 0.12 + h / 2, z, 12, 0.05).castShadow = false; cyl(g, 0.42, 0.42, 0.24, "#a8743f", s * 5.25, y + 0.26 + h, z, 12, 0.04).castShadow = false; } }
      for (let i = 0; i < 6; i++) box(g, 0.35, 13.4, 0.35, "#7a58bd", s * 4.6, 6.7, 9.6 - i * 9.6, 0.05).castShadow = false; }
  },
  bedroom: (g) => {
    floor(g, 22, 34, planks("#a8785a", "#80563e", 4), 7); room(g, 18, 15, 11.5, "#6f7fd0", "#ffffff", "#8c98dc");
    windowOn(g, -3.4, 6.6, -7.2, 4.2, 4.2, "#16205a"); orb(g, 0.62, "#fff3c0", -4.3, 7.4, -7.0, 1, 0.9).scale.z = 0.1; for (const [x, y] of [[-2.6, 7.7], [-2.1, 6.2], [-4.7, 5.6], [-3.0, 5.3]]) box(g, 0.12, 0.12, 0.05, toon("#ffffff", 1), x, y, -7.02, false);
    for (const x of [-6.2, -0.6]) box(g, 1.1, 5.6, 0.3, "#ffc21f", x, 6.4, -7.0); box(g, 7.4, 0.2, 0.2, "#7a4a2a", -3.4, 9.3, -6.9, 0.03);
    // bed, pillow, blanket, lamp, desk
    box(g, 4.6, 1.2, 8, "#7a4a2a", -5.6, 0.8, -2.4); box(g, 4.4, 0.8, 7.8, "#ffffff", -5.6, 1.7, -2.4, 0.04); box(g, 4.7, 0.7, 5, "#f0333f", -5.6, 2.0, -0.8); for (let i = 0; i < 3; i++) box(g, 4.72, 0.72, 0.5, "#ffc21f", -5.6, 2.0, -2.4 + i * 1.6, false); box(g, 3, 0.7, 1.5, "#dfe8ff", -5.6, 2.4, -5.3); box(g, 4.8, 3.6, 0.5, "#7a4a2a", -5.6, 2.2, -6.6);
    box(g, 1.8, 2.2, 1.8, "#a8643a", -1.7, 1.1, -5.6); cyl(g, 0.16, 0.4, 1.0, "#ffffff", -1.7, 2.7, -5.6, 14, 0.03); cyl(g, 0.5, 0.95, 1.0, toon("#ffd98a", 1), -1.7, 3.6, -5.6, 18, 0.05);
    box(g, 5, 0.3, 2.2, "#a8643a", 5.2, 2.8, -5.8); for (const x of [3, 7.4]) box(g, 0.3, 2.7, 1.9, "#8a5033", x, 1.35, -5.8); box(g, 2.7, 1.8, 0.25, "#2b2b33", 5.4, 4.2, -6.2); box(g, 2.4, 1.5, 0.1, toon("#5fd0ff", 0.9), 5.4, 4.2, -6.03, false); box(g, 0.3, 0.6, 0.3, "#2b2b33", 5.4, 3.2, -6.2, false);
    for (let l = 0; l < 2; l++) { box(g, 5, 0.2, 1, "#a8643a", 5.2, 6.7 + l * 1.7, -6.9); for (let i = 0; i < 6; i++) box(g, 0.4, 1.0 + (i % 3) * 0.12, 0.7, ["#ff5a5f", "#5fd068", "#ffc21f", "#38b6ff", "#ffffff", "#ff9636"][(i + l) % 6], 3.2 + i * 0.5, 7.35 + l * 1.7, -6.9, 0.03); } orb(g, 0.42, "#ffffff", 7.0, 7.3, -6.8);
    cyl(g, 3.6, 3.6, 0.08, "#ff8fc7", 1, 0.05, 3.4, 36, 0.05).castShadow = false; cyl(g, 2.5, 2.5, 0.1, "#ffd6e6", 1, 0.06, 3.4, 36, false).castShadow = false; for (const [x, z, c] of [[6.4, 1.6, "#5fd068"], [7.4, 2.4, "#38b6ff"], [6.7, 2.6, "#ffc21f"]] as [number, number, string][]) box(g, 0.8, 0.8, 0.8, c, x, 0.4, z);
  },
};

export class Stage {
  root = new THREE.Group(); town = new THREE.Group(); sets = new Map<PlaceName, THREE.Group>(); sun = new THREE.DirectionalLight(); hemi!: THREE.HemisphereLight; sky!: THREE.ShaderMaterial; stars: THREE.Group;
  drops: THREE.Mesh[] = []; now: PlaceName = "square";
  constructor(extra?: (S: THREE.Group) => void) {
    buildTown(this.root, this.sun, this.drops, extra);
    for (const o of [...this.root.children]) { const m = o as THREE.Mesh; if (o === this.sun || o === this.sun.target) continue; if ((o as THREE.HemisphereLight).isHemisphereLight) this.hemi = o as THREE.HemisphereLight; else if ((m.material as THREE.ShaderMaterial)?.isShaderMaterial) this.sky = m.material as THREE.ShaderMaterial; else this.town.add(o); }
    this.root.add(this.town);
    this.stars = new THREE.Group(); const r = rng(21), sm = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }), pts = new THREE.Group();
    for (let i = 0; i < 1100; i++) { const a = r() * 6.283, e = 0.12 + r() * 1.2, s = 1.2 + r() * 1.6, m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), sm); m.position.set(Math.cos(a) * Math.cos(e) * 480, Math.sin(e) * 480, Math.sin(a) * Math.cos(e) * 480); pts.add(m); }
    const moon = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: "#fff6cf", fog: false })); moon.scale.setScalar(26); moon.position.set(-70, 235, -400); pts.add(moon); bake(pts, this.stars); this.root.add(this.stars);
  }
  /** swap to a place. Sets are built on first use. */
  show(n: PlaceName, scene?: THREE.Scene) {
    const base = (n === "parknight" ? "park" : n === "beachnight" ? "beach" : n) as PlaceName, P = PLACES[n], M = P.mood; this.now = n;
    if (n !== "square" && n !== "night" && !this.sets.has(base)) { const s = new THREE.Group(), d = new THREE.Group(); build[base as keyof typeof build](s); bake(s, d); this.sets.set(base, d); this.root.add(d); }
    this.town.visible = n === "square" || n === "night"; this.sets.forEach((g, k) => (g.visible = k === base)); this.stars.visible = n === "night" || n === "parknight" || n === "beachnight";
    (this.sky.uniforms.top.value as THREE.Color).set(M.top); (this.sky.uniforms.hor.value as THREE.Color).set(M.hor);
    this.hemi.color.set(M.hemi[0]); this.hemi.groundColor.set(M.hemi[1]); this.hemi.intensity = M.hemi[2]; this.sun.color.set(M.sun[0]); this.sun.intensity = M.sun[1];
    (toon("#ffcf7a", 0.35) as THREE.MeshToonMaterial).emissiveIntensity = M.glow; (toon("#ffd98a", 0.6) as THREE.MeshToonMaterial).emissiveIntensity = M.glow + 0.25;
    if (scene) scene.fog = new THREE.Fog(M.hor, ...M.fog); this.aim(P.cam.l[0], P.cam.l[2]); return P;
  }
  /** keep the shadow box on the action */
  aim(x: number, z: number, y = 0) { const d = PLACES[this.now].mood.dir; this.sun.target.position.set(x, y, z); this.sun.position.set(x + d[0], y + d[1], z + d[2]); }
}

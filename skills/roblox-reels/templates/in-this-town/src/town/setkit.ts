// What sets are built from: moods (sky, light, fog) and room parts. Used by places.ts and more-places.ts.
import * as THREE from "three";
import { box, toon, canvasTex, INK } from "./kit";
import { cyl, ball } from "./world";

export type V = [number, number, number];
export type Mood = { top: string; hor: string; hemi: [string, string, number]; sun: [string, number]; dir: V; fog: [number, number]; glow: number };
export const DAY: Mood = { top: "#2f86e0", hor: "#c4e2f8", hemi: ["#e6f3ff", "#c4b08c", 1.35], sun: ["#fff3dc", 2.5], dir: [20, 52, 36], fog: [110, 420], glow: 0.35 };
export const NIGHT: Mood = { top: "#0b1440", hor: "#3a4a92", hemi: ["#a3b2f5", "#54508a", 1.55], sun: ["#ffe6bd", 1.5], dir: [-16, 40, 44], fog: [70, 300], glow: 1.5 };
export const ROOM: Mood = { ...DAY, hemi: ["#fff6e6", "#d8b890", 1.6], sun: ["#fff0d2", 2.0], dir: [14, 40, 44] };
export type Place = { mood: Mood; a: V; b: V; cam: { p: V; l: V; fov: number }; note: string; stars?: boolean };
export const tiles = (a: string, b: string, n = 8) => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 128, y * 128, 128, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };
export const planks = (base: string, line: string, n = 5) => { const t = canvasTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = line; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.strokeRect(i * 64, -5, 64, 270); g.beginPath(); g.moveTo(i * 64, 60 + i * 47); g.lineTo(i * 64 + 64, 60 + i * 47); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); return t; };
export const gm = () => (toon("#fff") as THREE.MeshToonMaterial).gradientMap;
export const floor = (g: THREE.Object3D, w: number, d: number, map: THREE.Texture, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map, gradientMap: gm() })); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; g.add(m); };
export const orb = (g: THREE.Object3D, r: number, c: string, x: number, y: number, z: number, sy = 1, em = 0) => { const m = new THREE.Mesh(ball, toon(c, em)); m.scale.set(r, r * sy, r); m.position.set(x, y, z); m.castShadow = true; const o = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); o.scale.set(1 + 0.045 / r, 1 + 0.045 / (r * sy), 1 + 0.045 / r); m.add(o); g.add(m); return m; };
/** three walls + ceiling, open to the camera; the ceiling lets the sun through */
export const room = (g: THREE.Object3D, w: number, d: number, h: number, wall: string, trim: string, ceil: string) => {
  box(g, w, h, 0.4, wall, 0, h / 2, -d / 2, false).castShadow = false; for (const s of [-1, 1]) { const m = box(g, 0.4, h, d + 24, wall, (s * w) / 2, h / 2, 12, false); m.castShadow = false; box(g, 0.15, 0.7, d + 24, trim, s * (w / 2 - 0.25), 0.35, 12, 0.03); }
  box(g, w, 0.7, 0.15, trim, 0, 0.35, -d / 2 + 0.25, 0.03); const c = box(g, w, 0.4, d + 24, toon(ceil, 0.42), 0, h, 12, false); c.castShadow = false;
};
export const lampHang = (g: THREE.Object3D, x: number, y: number, z: number, top: number, c: string) => { box(g, 0.07, top - y, 0.07, INK, x, (top + y) / 2, z, false); cyl(g, 0.25, 0.85, 0.7, c, x, y, z, 20, 0.05); orb(g, 0.34, "#fff2c0", x, y - 0.4, z, 1, 0.9); };
export const windowOn = (g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, sky: string, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); box(q, w + 0.5, h + 0.5, 0.2, "#ffffff", 0, 0, 0); box(q, w, h, 0.1, toon(sky, 0.55), 0, 0, 0.1, false); box(q, 0.16, h, 0.12, "#ffffff", 0, 0, 0.14, false); box(q, w, 0.16, 0.12, "#ffffff", 0, 0, 0.14, false); return q; };


// Goose from "Never Say Potato", with a moving neck, beak and wings.
import * as THREE from "three";
import { box } from "./kit";
import { bake } from "./world";
const WHITE = "#fbfaf4", ORANGE = "#ff9a26";
const gooseBody = (g: THREE.Object3D) => {
  box(g, 1.25, 1.05, 1.8, WHITE, 0, 1.25, 0, 0.045); box(g, 0.9, 0.5, 0.6, WHITE, 0, 1.6, -1.0, 0.045);
  for (const x of [-0.32, 0.32]) { box(g, 0.16, 0.7, 0.16, ORANGE, x, 0.4, 0, 0.03); box(g, 0.42, 0.12, 0.55, ORANGE, x, 0.07, 0.12, 0.03); }
};
const gooseHead = (h: THREE.Object3D, open = false) => { // pivot = base of the neck
  box(h, 0.46, 1.5, 0.46, WHITE, 0, 0.7, 0, 0.045); box(h, 0.72, 0.62, 0.85, WHITE, 0, 1.7, 0.12, 0.045);
  if (open) { box(h, 0.42, 0.12, 0.62, ORANGE, 0, 1.76, 0.8, 0.035).rotation.x = -0.35; box(h, 0.38, 0.1, 0.52, "#e87a10", 0, 1.48, 0.74, 0.035).rotation.x = 0.4; }
  else box(h, 0.42, 0.24, 0.62, ORANGE, 0, 1.62, 0.8, 0.035);
  for (const x of [-0.37, 0.37]) { box(h, 0.03, 0.2, 0.2, "#111111", x, 1.82, 0.26, false); box(h, 0.035, 0.07, 0.07, "#ffffff", x * 1.01, 1.86, 0.3, false); }
  for (const x of [-0.2, 0.2]) { box(h, 0.24, 0.2, 0.04, "#111111", x, 1.86, 0.56, false); box(h, 0.08, 0.08, 0.05, "#ffffff", x * 0.8, 1.9, 0.57, false); box(h, 0.3, 0.07, 0.06, "#111111", x, 2.0, 0.56, false).rotation.z = x > 0 ? 0.3 : -0.3; }
  for (const x of [-1, 1]) box(h, 0.06, 0.08, 0.34, "#111111", x * 0.38, 2.0, 0.28, false).rotation.x = 0.35; // permanent frown
};
const bakeTo = (f: (g: THREE.Group) => void) => { const s = new THREE.Group(), d = new THREE.Group(); f(s); bake(s, d); return d; };
let T: { body: THREE.Group; head: THREE.Group; open: THREE.Group };

/** goose with a moving neck, beak and wings */
export class Goose {
  root = new THREE.Group(); neck = new THREE.Group(); shut: THREE.Group; open: THREE.Group; wings: THREE.Group[] = []; hat = new THREE.Group();
  constructor(parent: THREE.Object3D) { T ||= { body: bakeTo(gooseBody), head: bakeTo((g) => gooseHead(g)), open: bakeTo((g) => gooseHead(g, true)) };
    this.root.add(T.body.clone()); this.shut = T.head.clone(); this.open = T.open.clone(); this.neck.add(this.shut, this.open, this.hat);
    this.neck.position.set(0, 1.55, 0.72); this.hat.position.set(0, 2.03, 0.1); this.root.add(this.neck);
    for (const x of [-0.66, 0.66]) { const w = new THREE.Group(); w.position.set(x, 1.65, 0); box(w, 0.14, 0.75, 1.35, "#eceade", 0, -0.32, -0.1, 0.035); this.root.add(w); this.wings.push(w); }
    parent.add(this.root); this.root.visible = false;
  }
  pose(f: number, p: [number, number, number], ry: number, o: { since?: number; honk?: boolean; flap?: number; walk?: number; look?: number; dip?: number; s?: number } = {}) {
    const n = o.since ?? 99; this.root.visible = n >= 0; if (n < 0) return;
    const k = n < 8 ? [0.2, 0.6, 1.1, 1.3, 1.2, 0.95, 0.92, 1][n] : 1, sq = n < 8 ? [1.6, 1.4, 1.1, 0.8, 0.85, 1.05, 1, 1][n] : 1, s = o.s ?? 1;
    this.root.scale.set(k * s / Math.sqrt(sq), k * s * sq, k * s / Math.sqrt(sq)); this.root.position.set(...p);
    const w = o.walk ?? 0; this.root.rotation.set(0, ry, Math.sin(f * 0.5) * 0.14 * w); this.root.position.y += Math.abs(Math.sin(f * 0.5)) * 0.18 * w;
    const honk = !!o.honk; this.shut.visible = !honk; this.open.visible = honk;
    this.neck.rotation.set((honk ? 0.35 : Math.sin(f * 0.11) * 0.05) + (o.dip ?? 0), (o.look ?? 0), 0);
    this.wings.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * ((o.flap ?? 0) * (0.9 + Math.sin(f * 1.25) * 0.75) + (honk ? 0.5 : 0))));
  }
}

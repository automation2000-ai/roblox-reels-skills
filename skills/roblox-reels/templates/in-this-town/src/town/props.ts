// Things only this reel needs. Build them here, register them with k.prop() in story.ts setup().
import * as THREE from "three";
import { box, toon } from "./kit";
import { cyl } from "./world";

/** the town's music box: a big radio on legs. `dead` turns its lights off. */
export class Radio {
  root = new THREE.Group(); light = (toon("#fff") as THREE.MeshToonMaterial).clone(); cones: THREE.Mesh[] = [];
  constructor() {
    const g = this.root; box(g, 4.2, 2.8, 1.4, "#ff5a5f", 0, 2.2, 0); box(g, 3.6, 0.7, 0.1, this.light, 0, 3.0, 0.74, 0.03);
    for (const x of [-1.15, 1.15]) { const c = cyl(g, 0.72, 0.72, 0.2, "#2b2b33", x, 1.75, 0.75, 24, 0.04); c.rotation.x = Math.PI / 2; const d = cyl(g, 0.36, 0.36, 0.26, "#ffd21f", x, 1.75, 0.8, 20, 0.03); d.rotation.x = Math.PI / 2; this.cones.push(c, d); }
    box(g, 2.6, 0.25, 0.3, "#2b2b33", 0, 4.05, 0); for (const x of [-1.5, 1.5]) box(g, 0.4, 0.8, 0.8, "#2b2b33", x, 0.4, 0);
    this.light.emissive.set("#ffd98a");
  }
  play(f: number, on: boolean) { const b = on ? 1 + Math.max(0, Math.sin(f * 0.4)) * 0.14 : 1; this.cones.forEach((c) => c.scale.set(b, 1, b)); this.light.color.set(on ? "#ffe9a0" : "#4a4f5c"); this.light.emissiveIntensity = on ? 0.8 : 0; }
}

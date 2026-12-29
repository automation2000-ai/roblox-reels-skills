// Headless film page: window.shoot(frame) -> JPEG data URL. Driven by render.mjs.
import * as THREE from "three";
import guy from "@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2";
import hand from "@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2";
import { Director, TOTAL, at, check } from "./town/engine";
import * as story from "./town/story";
(window as any).boot = async (w: number, h: number) => {
  for (const [n, u] of [["Luckiest Guy", guy], ["Patrick Hand", hand]]) document.fonts.add(await new FontFace(n, `url(${u})`).load());
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(w, h, false);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05;
  const problems = check(story), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, w / h, 0.3, 1500);
  const dir = problems.length ? null : new Director(story, scene);
  (window as any).shoot = (f: number, q = 0.95) => { dir!.update(f, cam); gl.render(scene, cam); return gl.domElement.toDataURL("image/jpeg", q); };
  (window as any).frameAt = at;
  return { total: TOTAL, shots: story.SHOTS.map((s) => [s.a, s.name]), problems };
};

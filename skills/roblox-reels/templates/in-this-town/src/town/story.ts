// Example reel "When the Music Stops". Replace the four tables below with your own story; engine.ts does the rest.
// W(line, word) and E(line) count script lines and words from 0. voice.py prints the numbers.
import { shot, sticker, W, E, Kit, Shot, StickerDef, YELLOW, RED, WHITE, lin, smooth } from "./engine";
import { Radio } from "./props";

const STOP = W(0, 8), BROKE = W(4, 3), HUM = W(6, 4), DANCE = W(7, 2);
let radio: Radio;
export const setup = (k: Kit) => { radio = new Radio(); k.prop(radio.root); };

export const SHOTS: Shot[] = [
  shot(0, 0, "hook", "square", [0.2, 4.4, 17], [0, 4.6, 4], 50, 0.005),
  shot(0, 5, "stops", "square", [0, 5.2, 22], [0, 5, 3], 54),
  shot(1, 0, "pops", "market", [0.3, 4.6, 14.5], [0, 4.4, 2], 50, 0.005),
  shot(2, 0, "oops", "park", [0, 3.2, 20], [0, 7.0, 3], 54, 0.005),
  shot(3, 0, "amira", "park", [0.4, 4.8, 15], [0, 4.5, 4], 48, 0.005),
  shot(4, 0, "broke", "square", [0, 4.4, 15.5], [0, 3.6, 3], 50, 0.006),
  shot(5, 0, "still", "night", [0, 7.4, 25], [0, 4.6, 2], 54, 0.003),
  shot(5, 5, "days", "night", [0.5, 4.4, 13], [0, 4.6, 4], 48, 0.005),
  shot(6, 0, "hum", "night", [-0.3, 4.6, 12.5], [0, 4.8, 4], 48, 0.006),
  shot(7, 0, "danced", "square", [0, 5.4, 22], [0, 4.8, 3], 54),
  shot(8, 0, "never", "bedroom", [0, 5.0, 15], [0, 4.6, 2], 50, 0.005),
  shot(9, 0, "would", "square", [0, 4.6, 14.5], [0, 4.7, 4], 48, 0.005),
];
export const STICKERS: StickerDef[] = [
  sticker("STOP!", RED, 2.4, STOP, W(1) - 2, 0, 9.4, 4),
  sticker("1 HOUR", YELLOW, 1.2, W(1, 4), W(2) - 2, 0, 6.15, 3),
  sticker("???", WHITE, 1.8, W(2, 4), W(3) - 2, 0, 12.2, 3),
  sticker("CRACK!", RED, 1.7, BROKE, W(5) - 2, 0, 6.6, 4),
  sticker("3 DAYS", YELLOW, 1.4, W(5, 6), W(6) - 2, 0, 7.2, 4),
  sticker("HMM", YELLOW, 1.2, HUM, W(7) - 2, 0.1, 7.2, 4),
];
/** camera shake: [frame, strength] */
export const KICKS: [number, number][] = [[STOP, 0.25], [BROKE, 0.35], [DANCE, 0.15]];

const crowd = (k: Kit, f: (n: "classic" | "mia" | "milo" | "zee" | "rex") => void) => ([["classic", 0, 5], ["mia", -3.3, 2.2], ["milo", 3.3, 2.2], ["zee", -5.2, -2], ["rex", 5.2, -2]] as const).forEach(([n, x, z]) => { k.put(n, x, 0, z); f(n); });

/** one entry per shot; t = frames since the cut */
export const POSES: Record<string, (k: Kit, t: number) => void> = {
  hook: (k, t) => { k.put("classic", 0, 0, 4 + t * 0.02); k.dance("classic"); k.face("classic", "grin", k.says(0)); k.show(radio.root, -3.4, 0, -0.5, 1, 0.3); radio.play(k.f, true); },
  stops: (k) => { const on = k.f < STOP; crowd(k, (n) => { if (on) { k.dance(n); k.face(n, "grin"); } else { const h = k.cast[n]; h.hips.position.y = 0; h.armL.rotation.z = -2.3; h.armR.rotation.z = 0.9; h.legL.rotation.x = -0.6; h.setFace("shocked"); } }); },
  pops: (k) => { const h = k.put("pops", 0, 0, 2); h.hips.position.y = 0; h.armL.rotation.x = -1.4; h.legL.rotation.x = -0.7; k.face("pops", "worried"); },
  oops: (k) => { const h = k.put("oops", 0, 4.6, 3, 0.3, 0, 0.25); h.hips.position.y = 0; h.armR.rotation.z = 2.9; h.armL.rotation.z = -0.8; h.legL.rotation.x = 0.6; h.legR.rotation.x = -0.4; k.face("oops", "nervous"); },
  amira: (k) => { const h = k.put("amira", 0, 0, 4, -0.1); h.legR.rotation.x = -0.9; h.armR.rotation.z = 0.6; k.face("amira", "worried", k.says(3)); },
  broke: (k) => { const on = k.f < BROKE; k.show(radio.root, 0, 0, 3, 1.25, 0, on ? 0 : -0.16); radio.play(k.f, on); k.puff(BROKE, 0, 2, 4.5, 1.3); },
  still: (k) => crowd(k, (n) => { const h = k.cast[n]; h.hips.position.y = 0; h.armL.rotation.z = -2.3; h.armR.rotation.z = 0.9; k.face(n, "bored"); }),
  days: (k) => { const h = k.put("classic", 0, 0, 4); h.armL.rotation.z = -2.3; h.armR.rotation.z = 0.9; k.face("classic", "suspicious"); },
  hum: (k) => { const h = k.put("classic", 0, 0, 4), q = smooth(lin(k.f, HUM - 4, HUM + 6)); h.armL.rotation.z = -2.3 * (1 - q); h.armR.rotation.z = 0.9 * (1 - q); h.head.rotation.z = Math.sin(k.f * 0.3) * 0.14 * q; k.face("classic", k.f < HUM ? "nervous" : "smile", k.f > HUM && (k.f >> 2) % 2 === 0); },
  danced: (k) => { crowd(k, (n) => { k.dance(n); k.face(n, "grin"); }); },
  never: (k) => { const h = k.put("classic", 0, 0, 3.2); h.armL.rotation.z = -0.4; h.armR.rotation.z = 0.4; h.head.rotation.z = Math.sin(k.f * 0.2) * 0.1; k.face("classic", "bored", (k.f >> 2) % 2 === 0); },
  would: (k) => { const h = k.put("classic", 0, 0, 4), q = smooth(lin(k.f, W(9), W(9) + 8)); h.armR.rotation.set(-1.45 * q, 0, -0.1); k.face("classic", k.f > E(9) ? "wink" : "smug", k.says(9)); },
};

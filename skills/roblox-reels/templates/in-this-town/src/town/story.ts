// Example reel "When the Music Stops". Replace the four tables below with your own story; engine.ts and moves.ts do the rest.
// W(line, word) and E(line) count script lines and words from 0. voice.py prints the numbers.
import { shot, sticker, W, E, Kit, Name, Shot, StickerDef, YELLOW, RED, WHITE } from "./engine";
import { Radio } from "./props";

const STOP = W(0, 8), BROKE = W(4, 3), HUM = W(6, 4), DANCE = W(7, 2);
let radio: Radio;
export const setup = (k: Kit) => { radio = new Radio(); k.prop(radio.root); };

// shot(line, word, name, place, camera, looks at, lens, creep, ...camera moves)
export const SHOTS: Shot[] = [
  shot(0, 0, "hook", "square", [0.4, 4.2, 16.5], [0, 4.6, 4], 50, 0.002, ["orbit", 16], ["push", 0.12]),
  shot(0, 5, "stops", "square", [0, 5.2, 22], [0, 5, 3], 54, 0.002, ["zoom", 9, STOP]),
  shot(1, 0, "pops", "library", [0.3, 4.6, 14.5], [0, 4.4, 2], 50, 0.002, ["truck", 2.2], ["whip", 26]),
  shot(2, 0, "oops", "snow", [0, 2.6, 19.5], [0, 7.2, 3], 54, 0.002, ["orbit", -26]),
  shot(3, 0, "amira", "pitch", [0.4, 4.6, 15], [0, 4.7, 4], 48, 0.002, ["push", 0.14], ["whip", -26]),
  shot(4, 0, "broke", "arcade", [0, 4.6, 16.5], [0, 4.0, 2], 50, 0.002, ["zoom", 10, BROKE]),
  shot(5, 0, "still", "night", [0, 9.5, 26], [0, 4.6, 2], 52, 0.002, ["crane", 5]),
  shot(5, 5, "days", "moon", [0, 4.6, 17], [0, 5.6, 4], 50, 0.002, ["pull", 0.35]),
  shot(6, 0, "hum", "rooftop", [-0.3, 4.6, 13], [0, 4.9, 4], 48, 0.002, ["push", 0.16]),
  shot(7, 0, "danced", "square", [0, 4.6, 20], [0, 5.0, 3], 54, 0.002, ["orbit", 30], ["hand", 0.6]),
  shot(8, 0, "never", "haunted", [0, 4.6, 15.5], [0, 4.9, 2], 50, 0.002, ["push", 0.2]),
  shot(9, 0, "would", "square", [0, 4.6, 14.5], [0, 4.7, 4], 48, 0.002, ["push", 0.12]),
];
export const STICKERS: StickerDef[] = [
  sticker("STOP!", RED, 2.2, STOP, W(1) - 2, 0, 9.0, 4),
  sticker("1 HOUR", YELLOW, 1.2, W(1, 4), W(2) - 2, 0, 6.35, 3),
  sticker("???", WHITE, 1.6, W(2, 4), W(3) - 2, 0, 12.0, 3),
  sticker("CRACK!", RED, 1.4, BROKE, W(5) - 2, 0, 6.0, 4),
  sticker("3 DAYS", YELLOW, 1.5, W(5, 6), W(6) - 2, 0, 8.2, 4),
  sticker("HMM", YELLOW, 1.2, HUM, W(7) - 2, 0.1, 7.4, 4),
];
/** camera shake: [frame, strength] */
export const KICKS: [number, number][] = [[STOP, 0.2], [BROKE, 0.35], [DANCE, 0.15]];

const CROWD = [["classic", 0, 4.4], ["mia", -3.7, 3.2], ["milo", 3.7, 3.2], ["zee", -5.4, -2], ["rex", 5.4, -2]] as const;
const crowd = (k: Kit, f: (n: Name) => void) => CROWD.forEach(([n, x, z]) => { k.put(n, x, 0, z); f(n); });
/** stopped in the middle of a dance step */
const statue = (k: Kit, n: Name) => { const h = k.hero(n); k.freeze(n); h.armL.rotation.z = -2.4; h.armR.rotation.z = 0.9; h.legL.rotation.x = -0.7; h.hips.rotation.z = 0.1; };

/** one entry per shot; t = frames since the cut */
export const POSES: Record<string, (k: Kit, t: number) => void> = {
  hook: (k) => { k.put("classic", 0, 0, 4); k.dance("classic", 0); k.look("classic", 0.2); k.face("classic", "grin", k.says(0)); k.show(radio.root, -3.4, 0, -0.5, 1, 0.3); radio.play(k.f, true); },
  stops: (k) => { crowd(k, (n) => { if (k.f < STOP) { k.dance(n); k.face(n, "grin"); } else { statue(k, n); k.squash(n, 1 - 0.1 * Math.exp(-(k.f - STOP) * 0.4)); k.hero(n).setFace("shocked"); } }); k.focus(STOP); },
  pops: (k, t) => { const h = k.put("pops", 0, 0, 2); k.freeze("pops"); h.armL.rotation.x = -1.4; h.legL.rotation.x = -0.7; k.look("pops", Math.sin(t * 0.16) * 0.9, 0, 1); h.head.rotation.set(0, 0, 0); k.face("pops", "worried"); },
  oops: (k) => { const h = k.put("oops", 0, 4.6 + Math.sin(k.f * 0.09) * 0.12, 3, 0.3, 0, 0.25); k.freeze("oops"); h.armR.rotation.z = 2.9; h.armL.rotation.z = -0.8; h.legL.rotation.x = 0.6; h.legR.rotation.x = -0.4; k.look("oops", 0, -1, 0.8); h.head.rotation.set(0, 0, 0); k.face("oops", "nervous"); },
  amira: (k) => { k.put("amira", 0, 0, 4, -0.1); k.say("amira", 3, "worried"); k.shiver("amira", 0.012); },
  broke: (k) => { const on = k.f < BROKE; k.show(radio.root, 0, on ? Math.abs(Math.sin(k.f * 0.2)) * 0.25 : 0, 2.6, 1.1, 0, on ? Math.sin(k.f * 0.2) * 0.05 : -0.16); radio.play(k.f, on); k.puff(BROKE, 0, 2, 4.5, 1.3); k.puff(BROKE + 3, 1.6, 3, 4.2, 0.8); k.focus(BROKE); k.put("robo", -4.0, 0, 0, 0.35); k.shock("robo", BROKE + 2, 0.3); k.face("robo", on ? "smile" : "shocked"); },
  still: (k) => crowd(k, (n) => { statue(k, n); k.face(n, "bored"); }),
  days: (k) => { k.put("classic", 0, 0.2, 4); statue(k, "classic"); k.look("classic", 0, 1, 0.7); k.hero("classic").head.rotation.set(0, 0, 0); k.face("classic", "suspicious"); },
  hum: (k) => { k.put("classic", 0, 0, 4); statue(k, "classic"); k.to("classic", HUM - 8, 12, () => { k.idle("classic"); k.hips("classic"); k.hero("classic").legL.rotation.x = 0; k.hero("classic").head.rotation.z = Math.sin(k.f * 0.3) * 0.16; }, true); k.face("classic", k.f < HUM ? "nervous" : "smile", k.f > HUM && (k.f >> 2) % 2 === 0); },
  danced: (k, t) => { crowd(k, (n) => { if (k.f < DANCE) { k.jump(n, W(7) + 2, 1.7, 12); } else k.dance(n); k.face(n, "grin"); }); k.confetti(DANCE, 0, 0.5, 2); void t; },
  never: (k) => { k.put("classic", 0, 0, 3.6); k.panic("classic"); k.face("classic", "nervous", (k.f >> 2) % 2 === 0); k.put("dot", -3.7, 0, 0.4, 0.5); k.dance("dot", 1); k.face("dot", "grin"); k.put("pops", 3.7, 0, 0.4, -0.5); k.dance("pops", 0); k.face("pops", "grin"); },
  would: (k) => { k.put("classic", 0, 0, 4); k.to("classic", W(9), 9, () => k.point("classic", "you"), true); if (k.f < E(9)) k.face("classic", "smug", k.says(9)); else { k.nod("classic", E(9) + 4); k.face("classic", "wink"); } },
};

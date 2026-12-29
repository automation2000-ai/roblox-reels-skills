# Moving characters and camera

Everything in `POSES` starts with `k.put(name, x, y, z, turn)`, then one move, then `k.face` or `k.say`. Moves are worked out from the frame number alone, because frames are filmed out of order: never store a value from one frame to the next. Use `W(line, word)` as the start frame of a move.

## Bodies (`src/town/moves.ts`)
| Call | What happens |
|---|---|
| `k.say(n, line, expr)` | Mouth, nod and hands on every word of a line. Use it for all dialogue |
| `k.face(n, expr, talk)`, `k.look(n, x, y)` | Face only; eyes and head toward a point on screen (-1 to 1). Call `look` first |
| `k.go(n, [x,z], [x,z], from, to, {run, scared, end})` | Walks or runs there with feet matched to the ground, turns, stops. Replaces `put` |
| `k.jump(n, at, height, length, [dx,dz])` | Crouch, stretch, land flat, dust |
| `k.shock(n, at)` | Ducks, shoots up, arms out, trembles. Goes well with `k.focus(at)` |
| `k.trip(n, at)`, `k.turn(n, at, from, to)`, `k.appear(n, at)` | Falls on the face; turns with a hop; pops into being |
| `k.nod(n, at)`, `k.no(n, at)` | Yes and no |
| `k.walk`, `k.run(n, scared)`, `k.sneak`, `k.dance(n, 0 to 3)` | On the spot. Dance steps follow `"bpm"` in reel.json |
| `k.up`, `k.wave`, `k.point(n, "l" "r" "up" "you")`, `k.hips`, `k.think`, `k.shrug`, `k.panic`, `k.laugh`, `k.cry`, `k.sit`, `k.shiver` | Poses that keep moving a little |
| `k.to(n, at, length, () => pose, true)` | Blends from the pose so far into a new one; `true` overshoots and settles |
| `k.squash(n, s)`, `k.freeze(n)` | Rubber body; completely still |

`put` already gives breathing, shifting weight and small head turns. Capes, tails and wind-up keys swing by themselves.

## Effects
`k.puff(at, x, y, z)` dust, `k.focus(at)` white comic lines around the picture, `k.confetti(at, x, y, z)`, `KICKS` camera shake.

## Camera
Add moves at the end of a shot: `shot(1, 0, "pops", "library", [0.3, 4.6, 14.5], [0, 4.4, 2], 50, 0.002, ["truck", 2.2], ["whip", 26])`. The framing you write is where `push` starts, where `pull`, `truck` and `crane` end, and the middle of an `orbit`.

| Move | Good for | Usual amount |
|---|---|---|
| `["push", n]` | closing in on a thought | 0.12 to 0.3 |
| `["pull", n]` | showing how alone or how many | 0.3 |
| `["orbit", degrees]` | heroes, crowds, depth | 15 to 30 |
| `["truck", x]`, `["crane", y]` | a place full of things | 2; 4 to 5 |
| `["zoom", degrees, frame]` | a hit on a word | 8 to 10 |
| `["whip", degrees]` | jumping to a new place in a list; minus comes from the other side | 26 |
| `["hand", n]` | chaos, chases | 0.6 to 1 |

## Check
A still hides bad movement. Look at three or four frames of each big move: `node render.mjs at 0:8-3,0:8+2,0:8+8 out/x_ 300`. Look for arms in front of faces, side characters hidden behind the hero's arms, and stickers on signs.

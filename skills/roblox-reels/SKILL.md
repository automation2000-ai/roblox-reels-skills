---
name: roblox-reels
description: Make a 30-60 s vertical (9:16) narrated "In this town, ..." story reel with original blocky characters, rendered in code with three.js - no Roblox Studio, no AI video generator. Ships a locked town style (9 heroes, 21 places, cast voices, character and camera moves) and one command that turns a story into the finished video with captions, sound, a thumbnail opening and post text with hashtags. Use when the user asks for a Roblox-style story reel, an "In this town" short, a blocky storytime Short/Reel/TikTok, or says "use the roblox reels skill".
---

# Roblox-style story reels, rendered in code

From a story to a finished clip with one command. The town, heroes, places, voices, captions and post text are locked in [references/style.md](references/style.md). **Read that file first**; a reel only changes the story, props and jokes.

The characters are original blocky figures. Never use Roblox logos, other creators' avatars, faces, scripts or videos.

## Make a clip
`REEL=<this skill>/scripts/reel.sh`. All other commands run inside the reel folder.

1. **Start:** `bash $REEL new my-reel && cd my-reel`. You get a working 20-second example to replace.
2. **Story:** write `story/script.txt`, one line per sentence: `[speaker] text {pause after, seconds}`. Speaker and pause are optional. Write numbers as words. Shape and length are in style.md.
3. **Voice:** `bash $REEL voice`. It prints every word with its number. The voice is the clock: all cuts, stickers and sounds hang on `line:word`, counted from 0.
4. **Pictures:** fill the tables in `src/town/story.ts`.
   - `SHOTS`: `shot(line, word, name, place, camera, lookAt, fov, creep, ...camera moves)`. Leave the camera out to use the place's tested one.
   - `POSES`: one function per shot name, built from ready moves (`k.say`, `k.go`, `k.jump`, `k.shock`, `k.dance` and more). **Read [references/animation.md](references/animation.md)** for all body and camera moves.
   - `STICKERS` and `KICKS` (camera shake). New things go in `src/town/props.ts`. Do not edit `engine.ts` for one story.
5. **Sound and text:** fill `story/reel.json`: `name`, `keys` (yellow caption words), `thumb`, `music` moods, `hush`, `sfx`, `post`. `python3 <skill>/scripts/mix.py --list` names every mood and effect (needs numpy, scipy and soundfile; `reel.sh setup` puts them in `~/.cache/roblox-reels-voice/venv/bin/python`).
6. **Look first:** `bash $REEL stills`, then open `out/stills.jpg`. Fix everything you see in one pass. For single frames: `node render.mjs at 3:2+6,7:end out/x_ 540`.
7. **Make it:** `bash $REEL`. Without a thumbnail it ends with a preview and `deliver/<name>-picture.jpg`.
8. **Thumbnail:** make it in Canva from that picture (rules in style.md), save it as `story/thumbnail.jpg`, run `bash $REEL` again. Finished frames are reused.
9. **Deliver** what is in `deliver/`: `<name>.mp4`, `<name>.jpg` (thumbnail), `<name>.txt` (post text). All three always share the same name; keep it when you copy them. Paste the post text in the reply. Say what you did not check; you cannot hear the sound, so ask the user to listen once.

Running it again only remakes what changed. Voice, captions and frames each remember what they were made from.

## Needs
- Node 20+, ffmpeg, Python 3.10+ with venv, Playwright with Chromium. No GPU.
- `reel.sh` installs the rest on first use (Python packages and about 120 MB of voice model from npm, checked by checksum). It works where huggingface.co is blocked.
- A 20-second reel takes about 2.5 minutes on 4 cores; expect 6 to 7 for a 60-second one. `BROWSERS=2` lowers the load.

## Rules that decide whether it looks good
- **A character big and readable in the first second.** The rule must be visible with the sound off.
- **Places full of their people.** Fill a place with those who belong there.
- **Vertical frames are narrow.** For a medium close-up use a field of view of 48-50 with the camera about 10 in front of the character.
- **Everything moves, each shot differently.** One body move and one camera move per shot.
- **Faces toward the camera.** Check every still for backs of heads. For dialogue shoot over the listener's shoulder, offset sideways.
- **Keep the lens out of things.** A camera inside a wall or a person renders black. The QA line `FRAMES ... black []` must be empty.
- **Big expressions only at turning points.** Mouth flaps only on spoken lines.
- **Stickers land on the word.** One idea per moment, inside the frame, not on a sign.
- **Hide the twist honestly or not at all.** If a prop would give the ending away, keep it out of frame until the reveal.

[references/direction.md](references/direction.md) has the pacing and refrain measured on viral reels of this format.

## When something fails
- `line 3: word times failed`: reword the line or spell the word under `"say"` in `reel.json` (`"amira": "AH M IH R AH"`).
- `shot ... has no entry in POSES`, `has no word 9`: the message names the line and lists its words.
- `WARNING outside the Shorts safe zone`: a caption is too wide; shorten the line.
- Quiet voice: the sound step names lines where effects come close to the voice. Turn those effects down.

## Files
| Path | What it is |
|---|---|
| `scripts/reel.sh` | The one command |
| `scripts/voice.py`, `mix.py`, `captions.py`, `post.py`, `short_qa.py`, `sheet.sh` | The steps behind it; they work for any story |
| `templates/in-this-town/` | The reel project: town, heroes, places, engine, example story |
| `templates/hat-town/` | Older example in Remotion, with its own scripts and 2K output. Its sound table fits only that story |
| `templates/reels-site/` | A swipeable reels page with a small server. Put videos in `v/` and list them in `meta.json` |
| `assets/audio/` | Music used only by Hat Town. It has no license statement; check your rights before you post a video with it |

For depth on one area read the `roblox-in-this-town` (what goes viral), `cartoon-3d-short` (rendering) and `captions` skills in this repo.

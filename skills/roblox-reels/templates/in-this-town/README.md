# In This Town (reel template)

Start a reel with `scripts/reel.sh new <folder>`, not by editing this folder.

| Path | What it is |
|---|---|
| `story/script.txt` | Narration, one sentence per line: `[speaker] text {pause}` |
| `story/reel.json` | Name, voice speed, yellow words, music, effects, thumbnail moment, post text |
| `src/town/story.ts` | Shots, stickers, shakes and one pose function per shot |
| `src/town/props.ts` | Things only this reel needs |
| `src/town/engine.ts` | Word times, camera moves, effects, checks. Shared, holds no story |
| `src/town/moves.ts` | How characters move |
| `src/town/heroes.ts`, `places.ts`, `world.ts`, `chars.ts`, `kit.ts`, `goose.ts` | The locked town |
| `src/town/words.json`, `total.json` | Made by the voice step |
| `render.mjs` | Films the page with Chromium: `film`, `stills`, `at`, `check` |

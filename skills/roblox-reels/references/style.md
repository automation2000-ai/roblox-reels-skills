# Locked style: "In this town"

New reels keep all of this and change only the story, props and jokes. If the user's own project has a newer style file, that file wins.

## Format
- 1080x1920, 30 fps, about 60 seconds, captions burned in, -14 LUFS.
- The first line starts "In this town, ..." and states one odd rule. The rule shows on screen in the first two seconds.
- Shape: rule, two or three quick examples, hero breaks or tests the rule, it gets out of hand, a turn, a last line that invites comments.
- About 160 to 215 words. Cut on every phrase, mostly 1 to 2 seconds a shot.

## Look
- Blocky original characters, toon shading, black ink lines, drawn faces, bright blue sky.
- Home base is the town square: town hall, bakery, fountain, toy shop, bench.
- Every shot has a camera move on top of a slow creep. Things pop in with a bounce. Hits shake the camera.
- Comic word stickers in Luckiest Guy: yellow, white or red with a black edge.

## Heroes
All in `templates/in-this-town/src/town/heroes.ts`. Pick one hero per reel to fit the story; the others can be side characters.

| Hero | Name in story.ts | [speaker] in script.txt | Looks like |
|---|---|---|---|
| The Kid | `classic` | none, or `[kid]` | yellow shirt, blue trousers, dark ponytail; the first hero and usual narrator |
| Zee the Skater | `zee` | not chosen yet | pink hoodie, teal beanie, purple hair, skateboard on back |
| Milo the Brain | `milo` | `[milo]` | round glasses, green vest, red bow tie, blue book |
| Captain Oops | `oops` | `[oops]` | clumsy superhero, blue suit, red mask and cape |
| Pops | `pops` | `[pops]` | grandpa, white moustache, flat cap, red braces, cane |
| Detective Dot | `dot` | `[dot]` | tan coat, hat, magnifying glass |
| Rex the Dino Kid | `rex` | `[rex]` | green dinosaur suit, smallest hero |
| Amira the Striker | `amira` | `[amira]` | teal hijab, red number 7 shirt, football |
| Beep the Robot | `robo` | not chosen yet | screen face, antenna, wind-up key on back |
| Mia (friend) | `mia` | not chosen yet | green shirt, orange hair |

- More speakers: `grandma`, `dave`, `mayor` (loudspeaker echo), `roach`. The voices live in `scripts/voice.py`. A new one goes under `"voices"` in `reel.json`: `"zee": ["af_nova", 1, 1.05]` (Kokoro voice, speed, pitch).
- A new hero needs one strong colour, one clear head shape and one prop.

## Places
Twenty-one sets. `src/town/places.ts` and `more-places.ts` hold them; a new one goes in `more-places.ts`.

| Kind | Names |
|---|---|
| Town | `square`, `night` (square at night), `park`, `parknight`, `rooftop` (city sunset, string lights) |
| Inside | `bakery`, `classroom`, `bus`, `market`, `bedroom`, `library`, `arcade`, `haunted` (stairs, portraits, knight) |
| Out of town | `beach`, `dusk` (beach in golden evening), `beachnight`, `pitch` (football stadium, full stands), `camp` (forest, tent, fire), `snow` (igloo, snowman, mountains) |
| Strange | `aisle9` (glowing memory jars), `moon` (rocket, Earth in the sky) |

- Use three or more places in each reel. Go back to the square for the start or the big moment.
- Change place on a new idea, not in the middle of a joke.
- Rooms are open on the camera side. Keep the camera at z 10 to 24. `reel.sh` refuses a camera that ends up in a wall, in the houses or under the ground, moves included.
- Signs on back walls (TOWN HALL, ARCADE, SHHH!) sit where stickers like to go. Check the stills.

## Movement
Nobody just stands there, and no two shots in a row move the same way. Details are in [animation.md](animation.md).
- Give each shot one body move and one camera move. Hold still only when the joke is that something is still.
- Every line of dialogue uses `k.say`, so head and hands follow the words.
- A big reaction starts with a small duck or crouch and ends with a settle.

## Captions
- Luckiest Guy, upper case, white with a black edge, key words yellow, up to three words.
- Size 4 % of the height, centred at 71.5 %, inside the Shorts safe zone. Keep signs and shirt logos away from that height.

## Sound
- Kokoro voices, speed 1.2. Music and effects are made in code. No outside tracks.
- Music stops for a beat on the big joke or turn (`"hush"`).

## Post text
Every clip ships with `<name>.txt`. Write it without being asked, and paste it in the reply that delivers the clip. `reel.sh` builds it from `"post"` in `reel.json` and stops when a rule is broken.
- Two lines: the odd rule, then a question to comment on. No tease line between them. One or two emoji.
- No blank lines. Rule, question and hashtags sit on three lines in a row.
- Exactly 5 hashtags. #fyp first, #roblox second, then 2 broad ones (#funny, #animation) and 1 about this story. Only tags that are true for the clip.
- YouTube: title up to 100 characters, same two lines, first 3 hashtags.

## Thumbnail
- Always made in Canva: 1080x1920, a clean frame from the clip, no captions, one big face, does not give away the ending. `reel.sh` saves that frame as `deliver/<name>-picture.jpg` (pick the moment with `"thumb"`).
- Label: 2 to 3 words, Luckiest Guy 124, black on yellow #ffd60a, black border, between 240 and 1680 px from the top (the Instagram grid crops the rest). Do not cover the mouth.
- If the user has a thumbnail design, copy a page in it, set the frame as background and change the label. Ask for the design or look in the project's notes; its link is not kept in this public repo.

## What a clip delivers
Three files with the same name: `<name>.mp4` (thumbnail in the first 0.4 seconds), `<name>.jpg` (the thumbnail as its own file) and `<name>.txt` (post text). No second, clean video.

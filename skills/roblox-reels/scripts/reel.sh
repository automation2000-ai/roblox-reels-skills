#!/usr/bin/env bash
# One command per clip.
#   reel.sh new <folder>     start a reel from the locked "In this town" template
#   reel.sh setup            once per machine, and npm packages for this reel
#   reel.sh voice            voice and word times; prints the word numbers story.ts and reel.json use
#   reel.sh stills           one still per shot in out/stills.jpg, look before you film
#   reel.sh                  everything: voice, sound, frames, captions, video, post text, QA -> deliver/
# Run it inside the reel folder. Run it again after a change: finished work is kept, only what changed is made again.
# Thumbnail: put the finished one at story/thumbnail.jpg and run it again. It then fills the first 0.4 seconds.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOME_DIR="${ROBLOX_REELS_HOME:-$HOME/.cache/roblox-reels-voice}"; PY="${PYTHON:-$HOME_DIR/venv/bin/python}"
KOKORO_SHA=fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478
die() { echo "reel.sh: $*" >&2; exit 1; }
hash_of() { cat "$@" | sha256sum | cut -d' ' -f1; }
fresh() { [ -f "out/$1.key" ] && [ "$(cat "out/$1.key")" = "$2" ]; }   # fresh <step> <hash>

setup() {
  for c in node npm ffmpeg python3 sha256sum; do command -v $c >/dev/null || die "$c is missing"; done
  mkdir -p "$HOME_DIR"
  if [ ! -x "$HOME_DIR/venv/bin/python" ]; then echo "python packages"; python3 -m venv "$HOME_DIR/venv"; fi
  "$HOME_DIR/venv/bin/python" -c "import kokoro_onnx, pocketsphinx, soundfile, scipy, PIL, fontTools, brotli" 2>/dev/null ||
    "$HOME_DIR/venv/bin/pip" install -q --disable-pip-version-check kokoro-onnx pocketsphinx soundfile scipy numpy pillow fonttools brotli
  if [ ! -f "$HOME_DIR/kokoro.onnx" ] || [ ! -f "$HOME_DIR/voices/af_heart.bin" ]; then
    # the voice comes from npm, so it also works where huggingface.co is blocked
    echo "voice model (about 120 MB)"; local t; t=$(mktemp -d)
    (cd "$t" && npm pack --silent kokoro-q8-shards@1.0.0 kokoro-js@1.2.1 >/dev/null && mkdir q8 js && tar xzf kokoro-q8-shards-*.tgz -C q8 && tar xzf kokoro-js-*.tgz -C js)
    cat "$t"/q8/package/kokoro-q8.part{0,1,2,3,4,5}.bin > "$t/kokoro.onnx"
    [ "$(hash_of "$t/kokoro.onnx")" = "$KOKORO_SHA" ] || die "the voice model does not match its checksum, not using it"
    rm -rf "$HOME_DIR/voices"; cp -R "$t/js/package/voices" "$HOME_DIR/voices"; mv "$t/kokoro.onnx" "$HOME_DIR/kokoro.onnx"; rm -rf "$t"
  fi
  if [ -f package.json ] && [ ! -d node_modules/three ]; then echo "node packages"; npm install --silent --no-audit --no-fund; fi
}
voice() {
  local k; k=$( { cat story/script.txt "$HERE/voice.py"; "$PY" -c 'import json; c=json.load(open("story/reel.json")); print([c.get(k) for k in ("speed","tail","say","voices","bpm")])'; } | sha256sum | cut -d' ' -f1)
  if fresh voice "$k" && [ -f story/voice/voice_t.wav ] && [ -z "${1:-}" ]; then echo "voice: no change"; return; fi
  "$PY" "$HERE/voice.py" "$HOME_DIR"; echo "$k" > out/voice.key
}
stills() { rm -f out/still_*.jpg; node render.mjs stills out/still_ 540; bash "$HERE/sheet.sh" out/stills.jpg out/still_*.jpg; echo "look at out/stills.jpg"; }
all() {
  local name total font keys thumb k; name=$(node -p 'JSON.parse(require("fs").readFileSync("story/reel.json")).name')
  [[ "$name" =~ ^[a-z0-9-]+$ ]] || die "reel.json: name may only hold small letters, numbers and dashes"
  mkdir -p deliver; "$PY" "$HERE/post.py" > out/post.txt
  echo "1/6 voice"; voice
  node render.mjs check
  total=$("$PY" -c 'import json; print(json.load(open("src/town/total.json"))["total"])')
  echo "2/6 sound"; "$PY" "$HERE/mix.py"
  echo "3/6 captions"; font=out/LuckiestGuy.ttf
  [ -f "$font" ] || "$PY" -c 'import sys; from fontTools.ttLib import TTFont; f=TTFont(sys.argv[1]); f.flavor=None; f.save(sys.argv[2])' node_modules/@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2 "$font"
  keys=$("$PY" -c 'import json; print(",".join(json.load(open("story/reel.json")).get("keys", [])))'); mkdir -p out/captions
  k=$( { cat src/town/words.json "$HERE/captions.py"; echo "$total $keys"; } | sha256sum | cut -d' ' -f1); local cap=""
  if fresh captions "$k" && [ -f out/captions/captions_alpha.mov ]; then echo "captions: no change"; else rm -f out/captions.key   # drawn while the frames are filmed
    "$PY" "$HERE/captions.py" src/town/words.json out/captions --no-green --w 1080 --h 1920 --frames "$total" --size 0.04 --max-width 0.64 --font "$font" --keys "$keys" > out/captions.log & cap=$!; fi
  echo "4/6 frames"; node render.mjs film ${BROWSERS:-} || { [ -z "$cap" ] || kill "$cap" 2>/dev/null; die "filming failed"; }
  [ "$(find out/frames -name '*.jpg' | wc -l)" -eq "$total" ] || die "frames are missing, run it again"
  if [ -n "$cap" ]; then wait "$cap" || die "captions failed"; grep WARNING out/captions.log || true; echo "$k" > out/captions.key; fi
  echo "5/6 video"
  # full-range JPEG frames (bt601) -> bt709 video, captions on top, in one encode
  local S="scale=1080:1920:in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1"
  local main="[0:v]$S[a];[1:v]scale=1080:1920:out_color_matrix=bt709,format=yuva420p[c];[a][c]overlay=format=yuv420:shortest=1,setsar=1" in=(-framerate 30 -i out/frames/%04d.jpg -i out/captions/captions_alpha.mov -i audio/mix.wav)
  local enc=(-c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart) out
  thumb=story/thumbnail.jpg; rm -f deliver/*.mp4 deliver/*.jpg deliver/*.txt   # clip, thumbnail and text share one name
  if [ -f "$thumb" ]; then out="deliver/$name.mp4"
    ffmpeg -y -v error "${in[@]}" -loop 1 -framerate 30 -t 0.4 -i "$thumb" -filter_complex "$main[m];[3:v]$S[t];[t][m]concat=n=2:v=1:a=0[v];[2:a]adelay=400:all=1[s]" -map "[v]" -map "[s]" "${enc[@]}" "$out"; cp "$thumb" "deliver/$name.jpg"
  else out="deliver/$name-no-thumbnail.mp4"
    ffmpeg -y -v error "${in[@]}" -filter_complex "$main[v]" -map "[v]" -map 2:a "${enc[@]}" "$out"
    node render.mjs at "$(node -p 'JSON.parse(require("fs").readFileSync("story/reel.json")).thumb ?? "0:0+20"')" out/thumb_ 1080 >/dev/null; mv out/thumb_*.jpg "deliver/$name-picture.jpg"
  fi
  cp out/post.txt "deliver/$name.txt"
  echo "6/6 QA"; "$PY" "$HERE/short_qa.py" "$out" out/qa | grep -E "^(SPECS|LOUDNESS|FRAMES)"
  echo; ls -1 deliver | sed 's/^/deliver\//'
  [ -f "$thumb" ] || printf '\nNEXT: make the thumbnail from deliver/%s-picture.jpg (Canva), save it as story/thumbnail.jpg and run this again.\n' "$name"
}
case "${1:-all}" in
  new) [ -n "${2:-}" ] || die "give a folder name"; [ ! -e "$2" ] || die "$2 already exists"; cp -R "$HERE/../templates/in-this-town" "$2"; echo "made $2. Next: cd $2, write story/script.txt, story/reel.json and src/town/story.ts, then run reel.sh";;
  setup|voice|stills|all) [ "${1:-all}" = setup ] || [ -f story/script.txt ] || die "run this inside a reel folder (reel.sh new <folder>)"; [ ! -f story/script.txt ] || mkdir -p out; setup
    case "${1:-all}" in voice) voice force;; stills) voice; stills;; all) all;; esac;;
  *) sed -n '2,10p' "$0"; exit 1;;
esac

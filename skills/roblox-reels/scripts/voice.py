"""Narration (Kokoro, local) and word times (pocketsphinx forced alignment) for any story. Run in the reel folder.
python voice.py <models dir>   story/script.txt + story/reel.json -> story/voice/voice_t.wav (48 kHz), src/town/words.json, src/town/total.json
Script line:  [speaker] text {pause after, seconds}      speaker and pause are optional; no speaker = the Kid"""
import json, math, re, sys
from pathlib import Path
import numpy as np, onnxruntime as ort, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx.tokenizer import Tokenizer
from pocketsphinx import Decoder

MODELS = Path(sys.argv[1]); CFG = json.load(open("story/reel.json")); SPEED = CFG.get("speed", 1.2); SR, FPS = 24000, 30
# locked cast: kokoro voice, speed against the reel's speed, pitch. "voices" in reel.json adds or overrides.
VOICE = {"kid": ("af_heart", 1, 1), "dot": ("af_kore", 1, 1), "oops": ("am_michael", .92, .94), "pops": ("bm_george", .95, .9), "amira": ("af_bella", 1, 1.05),
         "milo": ("am_puck", .97, 1.14), "rex": ("af_sky", .9, 1.22), "roach": ("bm_fable", .92, 1.38), "dave": ("am_puck", 1, 1), "mayor": ("am_fenrir", .9, 1), "grandma": ("bf_emma", .85, 1)}
VOICE |= {k: tuple(v) for k, v in CFG.get("voices", {}).items()}

lines = []
for n, l in enumerate(x.strip() for x in open("story/script.txt", encoding="utf-8") if x.strip()):
    who, text, gap = re.match(r"(?:\[(\w+)\] )?(.*?)(?: \{([\d.]+)\})?$", l).groups(); who = who or "kid"
    if who not in VOICE: sys.exit(f"line {n}: no voice for [{who}]. Known: {', '.join(VOICE)}. Add it under \"voices\" in story/reel.json.")
    if re.search(r"\d", text): sys.exit(f"line {n}: write numbers as words: {text}")
    if any(not re.search("[A-Za-z]", w) for w in text.split()): sys.exit(f"line {n}: a word has no letters (a lone dash?): {text}")
    lines.append((who, text, float(gap) if gap is not None else .09))

sess = ort.InferenceSession(str(MODELS / "kokoro.onnx"), providers=["CPUExecutionProvider"]); tok = Tokenizer(); styles = {}
def phonemes(text, voice): return tok.phonemize(text, "en-gb" if voice[0] == "b" else "en-us")
def say(text, voice, speed):
    if voice not in styles: styles[voice] = np.fromfile(MODELS / "voices" / f"{voice}.bin", np.float32).reshape(-1, 1, 256)
    ids = tok.tokenize(phonemes(text, voice))
    y = sess.run(None, {"input_ids": np.array([[0, *ids, 0]], np.int64), "style": styles[voice][len(ids)], "speed": np.array([speed], np.float32)})[0].ravel()
    loud = np.where(np.abs(y) > 0.012)[0]; y = y[max(0, loud[0] - 480): loud[-1] + 1200]
    return y / np.abs(y).max() * 0.85

# names and odd words are not in the aligner's dictionary: spell them from the voice's own phonemes
ARPA = {"tʃ": "CH", "dʒ": "JH", "ʧ": "CH", "ʤ": "JH", "eɪ": "EY", "aɪ": "AY", "ɔɪ": "OY", "aʊ": "AW", "oʊ": "OW", "əʊ": "OW", "A": "EY", "I": "AY", "Y": "OY", "W": "AW", "O": "OW", "Q": "OW", "ɜː": "ER", "ɝ": "ER", "ɚ": "ER", "ɜ": "ER",
        "i": "IY", "ɪ": "IH", "ᵻ": "IH", "ɛ": "EH", "e": "EH", "æ": "AE", "a": "AA", "ɑ": "AA", "ɒ": "AA", "ɔ": "AO", "ʊ": "UH", "u": "UW", "ʌ": "AH", "ə": "AH", "ɐ": "AH", "ᵊ": "AH", "p": "P", "b": "B", "t": "T", "d": "D", "ɾ": "T", "k": "K", "ɡ": "G", "g": "G",
        "f": "F", "v": "V", "θ": "TH", "ð": "DH", "s": "S", "z": "Z", "ʃ": "SH", "ʒ": "ZH", "h": "HH", "m": "M", "n": "N", "ŋ": "NG", "l": "L", "ɹ": "R", "r": "R", "w": "W", "j": "Y"}
SAY = {"amira": "AH M IH R AH", "milo": "M AY L OW", "milo's": "M AY L OW Z", "oops": "UW P S", "cockroach": "K AA K R OW CH"} | CFG.get("say", {})
def spell(word):
    if word in SAY: return SAY[word]
    p, out = re.sub(r"[ˈˌː]", "", phonemes(word, "af_heart")), []
    while p:
        n = 2 if p[:2] in ARPA else 1
        if p[:n] in ARPA: out.append(ARPA[p[:n]])
        p = p[n:]
    if not out: sys.exit(f'cannot spell "{word}": add it under "say" in story/reel.json, like "amira": "AH M IH R AH"')
    print(f"  new word {word}: {' '.join(out)}"); return " ".join(out)
dec = Decoder(samprate=16000, lm=None, loglevel="FATAL")
norm = lambda w: re.sub(r"[^a-z']", "", w.lower().replace("’", "'")).strip("'")
def align(y, ws, n):
    pcm = (np.clip(resample_poly(np.pad(y, 2400), 2, 3), -1, 1) * 32767).astype(np.int16).tobytes(); ws = [norm(w) for w in ws]
    for w in ws:
        if not dec.lookup_word(w): dec.add_word(w, spell(w), True)
    dec.set_align_text(" ".join(ws)); dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
    seg = [(s.start_frame / 100 - .1, (s.end_frame + 1) / 100 - .1) for s in (dec.seg() or []) if s.word[0] not in "<["]
    if len(seg) != len(ws): sys.exit(f"line {n}: word times failed for: {' '.join(ws)}. Reword it or fix a word under \"say\" in story/reel.json.")
    return seg

out, words, t = [np.zeros(int(.05 * SR))], [], int(.05 * SR) / SR
for i, (who, text, gap) in enumerate(lines):
    voice, speed, pitch = VOICE[who]; toks = text.split(); y = say(re.sub(r'["“”]', "", text), voice, SPEED * speed / pitch)
    if pitch != 1: y = resample_poly(y, 100, round(100 * pitch))
    ws = [{"w": w, "line": i, "s": round(t + max(0, s), 3), "e": round(t + e, 3)} for (s, e), w in zip(align(y, toks, i), toks)]
    if who == "mayor":  # loudspeaker echo rings into the pause
        z = np.pad(y, (0, int(.6 * SR)))
        for k, g in ((.16, .4), (.32, .2), (.48, .1)): n = int(k * SR); z[n:n + len(y)] += y * g
        y = z * .85; gap = max(0, gap - .6)
    g = np.zeros(int(gap * SR)); out += [y, g]; t += (len(y) + len(g)) / SR; words += ws
    print(f"{i:2d} {ws[0]['s']:6.2f}-{ws[-1]['e']:6.2f} {who:7s} " + " ".join(f"{k}={w['w']}" for k, w in enumerate(ws)))
Path("story/voice").mkdir(exist_ok=True)
sf.write("story/voice/voice_t.wav", resample_poly(np.concatenate(out), 2, 1), 48000)
total = math.ceil((words[-1]["e"] + CFG.get("tail", 1.5)) * FPS)
json.dump(words, open("src/town/words.json", "w"), indent=0); json.dump({"total": total, "bpm": CFG.get("bpm", 112)}, open("src/town/total.json", "w"))
print(f"{len(words)} words, {total / FPS:.1f} s, {len(words) / words[-1]['e'] * 60:.0f} words a minute with pauses")

"""Music and effects made in code (no samples, no outside tracks), voice on top, -14 LUFS. Works for any story.
python mix.py          reads story/reel.json, src/town/words.json, total.json -> audio/mix.wav, audio/cues.md
python mix.py --list   names of all moods and effects
reel.json:  "music": [[time, mood], ...]   a mood lasts until the next one
            "hush":  [[from, to], ...]     music stops (big joke, turn)
            "sfx":   [[time, effect, loudness, pan?, pitch?], ...]
Times: "3:2" = line 3 word 2 (from 0), "3:2+6" = six frames later, "3:end", "end"."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, lfilter, sosfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR, FPS = 48000, 30
r = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
env = lambda x, a, d: np.minimum(1, x / a) * np.exp(-x / d)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
band = lambda lo, hi: butter(2, [lo, hi], "band", fs=SR, output="sos")

# ---- instruments (locked: pluck, bass, bell, clap, kick, pad)
def pluck(m, d=1.1, bright=.5):
    p = int(SR / hz(m)); b = np.zeros(int(d * SR)); b[:p] = r.uniform(-1, 1, p); b[:p] = lfilter([bright], [1, bright - 1], b[:p])
    y = lfilter([1], np.r_[1, np.zeros(p - 1), -.498, -.498], b); return y / (np.abs(y).max() + 1e-9)
cache = {}
def pk(m, bright=.5):
    if (m, bright) not in cache: cache[m, bright] = pluck(m, 1.1, bright)
    return cache[m, bright]
def bass(m, d=.4): x = tt(d); return (np.sin(2 * np.pi * hz(m) * x) + .25 * np.sin(4 * np.pi * hz(m) * x)) * env(x, .006, d * .5)
def pad(ns, d):
    x = tt(d); y = sum(np.sin(2 * np.pi * hz(m) * x + k) + .5 * np.sin(2 * np.pi * hz(m) * 1.004 * x) for k, m in enumerate(ns)); return y / len(ns) * np.minimum(1, np.minimum(x / .5, (d - x) / .5))
def clap(): x = tt(.16); return sosfilt(band(900, 4200), r.standard_normal(len(x))) * env(x, .002, .035)
def kick(): x = tt(.25); return np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 40)) / SR) * env(x, .002, .08)
def bell(m, d=1.6): x = tt(d); f = hz(m); return (np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * f * 3.01 * x) * np.exp(-x * 9)) * env(x, .003, .4)

# ---- moods: each plays beat b (length B) at time t through play(sound, time, loudness, pan)
CH = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]
MINOR = [(45, [57, 60, 64]), (45, [57, 60, 64]), (41, [57, 60, 65]), (40, [56, 59, 64])]
SNEAK = [(45, [57, 60, 64, 69]), (45, [57, 60, 64, 69]), (40, [56, 59, 64, 68]), (45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (48, [60, 64, 67, 72]), (40, [56, 59, 64, 68]), (45, [57, 60, 64, 69])]
MEL = [67, None, 72, 72, 76, None, 72, None, 79, None, 77, 76, 74, None, 71, None]
SNEAKMEL = [69, None, 72, 71, 69, None, 64, None, 68, None, 71, 68, 69, None, None, 76]
TUNE = [76, 74, 72, 67, 69, 72, 71, 67, 76, 79, 77, 76, 74, 72, 71, 74]
BOX = [81, None, 76, 77, None, 76, 72, None, 80, None, 76, 74, None, 71, 68, None]
def party(play, b, t, B):  # the sunny town tune
    root, ch = CH[(b // 4) % 4]; play(bass(root if b % 2 == 0 else root - 5, .3), t, .36); play(kick(), t, .24 if b % 2 == 0 else .1)
    for n in ch[1:]: play(pk(n), t + B / 2, .13, .2)
    play(clap(), t + B / 2, .09); q = MEL[b % 16]
    if q: play(pk(q + 12, .8), t, .25, -.2); play(bell(q, .5), t, .05)
def sneaky(play, b, t, B):  # tiptoe oom-pah
    root, ch = SNEAK[(b // 4) % 8]; play(bass(root if b % 2 == 0 else root - 5, .3), t, .38); play(clap(), t + B / 2, .08); q = SNEAKMEL[b % 16]
    if b % 2 == 0: play(kick(), t, .26)
    for n in ch[1:]: play(pk(n), t + B / 2, .13, .2)
    if q: play(pk(q + 12, .8), t, .24, -.2)
def panic(play, b, t, B):  # fast minor gallop, for chases
    root, ch = MINOR[(b // 2) % 4]; play(kick(), t, .34); play(kick(), t + B / 2, .2)
    for q in range(2): play(bass(root + 12 * q, .16), t + q * B / 2, .38); play(clap(), t + q * B / 2 + B / 4, .08)
    for q in range(4): play(pk(ch[(b + q) % 3] + (24 if q == 3 else 12), .8), t + q * B / 4, .19, (-.3, .3)[q % 2])
def soft(play, b, t, B):  # quiet talk
    root, ch = CH[(b // 4) % 4]
    if b % 2 == 0: play(bass(root, .9), t, .24)
    if b % 4 == 0: play(pad([n - 12 for n in ch], 4 * B + .4), t, .2)
    play(pk(ch[(b * 2) % 4], .4), t, .17, -.2); play(pk(ch[(b * 2 + 1) % 4], .4), t + B / 2, .13, .2)
def warm(play, b, t, B):  # tender memory
    root, ch = CH[(b // 4) % 4]; play(pk(ch[b % 4], .4), t, .3, .15); play(pk(ch[(b + 2) % 4] + 12, .4), t + B / 2, .16, -.15)
    if b % 2 == 0: play(bell(TUNE[(b // 2) % 16], 1.8), t, .12)
    if b % 4 == 0: play(pad([root + 12] + ch[:3], 4 * B + .8), t, .26); play(bass(root, 1.2), t, .26)
def sleep(play, b, t, B):  # music box lullaby
    root, ch = CH[(b // 4) % 4]; play(bell(TUNE[b % 16] + 12, 1.4), t, .13, -.2); play(bell(ch[b % 3] + 12, 1.0), t + B / 2, .06, .3)
    if b % 4 == 0: play(pad([root + 12] + ch[:3], 4 * B + .5), t, .13)
def eerie(play, b, t, B):  # spooky music box over a pulse
    lo = [45, 45, 41, 40][(b // 4) % 4]
    if b % 4 == 0: play(pad([lo + 12, lo + 19, lo + 24], 4 * B + .4), t, .17)
    for q in range(2):
        play(bass(lo - 12 + 12 * q, .2), t + q * B / 2, .16 if q else .3); n = BOX[(b * 2 + q) % 16]
        if n: play(bell(n, 1.1), t + q * B / 2, .12, (-.25, .25)[q]); play(pk(n - 12, .4), t + q * B / 2, .09)
def deep(play, b, t, B):  # slow drone, far bells
    if b % 4 == 0: play(pad([33, 40, 45, 52], 4 * B + .6), t, .42)
    q = BOX[(b * 3) % 16]
    if b % 2 == 0 and q:
        for e, g, p in ((0, .12, -.4), (.33, .06, 0), (.66, .03, .4)): play(bell(q - 12, 1.8), t + e, g, p)
def west(play, b, t, B):  # slow showdown
    if b % 2 == 0: play(bass(40, .9), t, .4); play(pk(52, .5), t, .28); play(pk(59, .5), t + B / 2, .2, .2)
    if b % 4 == 3: play(bell([64, 67, 66, 71][(b // 4) % 4], 1.6), t, .13)
    if b % 4 == 0: play(pad([40, 52, 55, 59], 4 * B + .4), t, .2)
MOODS = {f.__name__: f for f in (party, sneaky, panic, soft, warm, sleep, eerie, deep, west)}

# ---- effects: every one takes a pitch factor p and returns a sound
def noise(d, lo, hi): return sosfilt(band(lo, hi), r.standard_normal(int(d * SR)))
def formant(x, fs): return sum(sosfilt(band(f * .82, f * 1.2), x) * g for f, g in fs)
def saw(f): p = np.cumsum(f) / SR; return 2 * (p % 1) - 1
def swell(a, b, d): x = tt(d); return np.sin(2 * np.pi * np.cumsum(a + (b - a) * (x / d)) / SR) * np.sin(np.pi * x / d) * .5
def layer(*parts):  # (delay seconds, sound)
    y = np.zeros(max(int(a * SR) + len(s) for a, s in parts))
    for a, s in parts: i = int(a * SR); y[i:i + len(s)] += s
    return y
def pop(p=1): x = tt(.13); return np.sin(2 * np.pi * np.cumsum(420 * p + 900 * p * np.minimum(1, x / .035)) / SR) * env(x, .002, .035) + .25 * r.standard_normal(len(x)) * np.exp(-x / .004)
def ding(p=1): return bell(84 + 12 * np.log2(p), .9)
def tick(p=1): return bell(98 + 12 * np.log2(p), .12) + pop(2.4 * p)[:int(.12 * SR)] * .4
def whoosh(p=1): x = tt(.5); return noise(.5, 500 * p, 3200 * p) * np.sin(np.pi * x / .5) ** 2
def thump(p=1): x = tt(.4); return np.sin(2 * np.pi * np.cumsum(60 * p * (1 + 2 * np.exp(-x * 30))) / SR) * env(x, .002, .12)
def step(p=1): return thump(1.8 * p)
def smash(p=1): x = tt(.7); return noise(.7, 700 * p, 7000) * env(x, .002, .16) * 1.2
def crash(p=1): return layer((0, thump(.77 * p)), (0, smash() * .35))
def glass(p=1): return bell(96 + 12 * np.log2(p), .6) + bell(103 + 12 * np.log2(p), .6) * .6
def creak(p=1): x = tt(.5); return np.tanh(3 * saw(p * (90 + 100 * x + 20 * np.sin(2 * np.pi * 7 * x)))) * np.sin(np.pi * x / .5) * .25
def scratch(p=1): x = tt(.4); return noise(.4, 700, 5000) * np.abs(np.sin(2 * np.pi * 5 * p * x)) * np.minimum(1, (.4 - x) / .05) + swell(900 * p, 200 * p, .4) * .5
def boing(p=1): x = tt(.5); return np.sin(2 * np.pi * np.cumsum(p * (180 + 90 * np.sin(2 * np.pi * 11 * x) * np.exp(-x * 5))) / SR) * env(x, .004, .16)
def hop(p=1): return swell(280 * p, 760 * p, .22)
def grow(p=1): return layer((0, swell(260 * p, 900 * p, .4)), (.05, boing(p)))
def fall(p=1): return swell(1500 * p, 350 * p, .3)
def glow(p=1): return swell(240 * p, 620 * p, .8)
def power_down(p=1): return swell(500 * p, 70 * p, .5)
def splash(p=1): x = tt(.35); return sosfilt(butter(2, 1400 * p, "high", fs=SR, output="sos"), r.standard_normal(len(x))) * env(x, .01, .09)
def bubble(p=1): return layer(*((q * .09, pop(p * (1.2 + .3 * q))) for q in range(4)))
def bite(p=1): s = splash(p); return layer((0, s[:int(.05 * SR)] * 1.5), (.08, s[:int(.09 * SR)] * 1.5))
def sad(p=1): x = tt(.42); y = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(p * (196 - 143 * x)) / SR)) * env(x, .01, .2) * .45; return layer((0, y), (.3, y * .8))
def fanfare(p=1): s = 12 * np.log2(p); return layer(*((q * .09, bell(n + s, .8)) for q, n in enumerate((67, 72, 76, 79))))
def shimmer(p=1): s = 12 * np.log2(p); return layer(*((q * .055, bell(n + s, 1.2)) for q, n in enumerate((72, 76, 79, 84, 88, 91))))
def sting(p=1): x = tt(.9); return sum(np.tanh(2 * saw(np.full(len(x), p * hz(k)))) * env(x, .01, .4) for k in (33, 39, 45, 46)) * .3
def heartbeat(p=1): return layer((0, thump(.8 * p)), (.12, thump(.7 * p) * .65))
def gong(p=1): s = 12 * np.log2(p); return sum(bell(k + s, 2.2) * (1 if k < 60 else .5) for k in (48, 55, 60, 72))
def firework(p=1): x = tt(.8); return layer((0, swell(500 * p, 1500 * p, .35) * .5), (.35, thump(.9)), (.41, noise(.8, 1500, 9000) * np.exp(-x / .22) * (r.random(len(x) // 400 + 1) > .45).repeat(400)[:len(x)] * .5))
def thunder(p=1): x = tt(1.3); return noise(1.3, 40 * p, 500 * p) * env(x, .004, .4) * 2.2
def zap(p=1): x = tt(.45); return np.tanh(noise(.45, 1200 * p, 9000) * 3 * (r.random(len(x) // 300 + 1) > .4).repeat(300)[:len(x)]) * env(x, .001, .18)
def wind(p=1): x = tt(2.4); return noise(2.4, 200 * p, 600 * p) * np.sin(np.pi * x / 2.4) ** 2
def honk(p=1): x = tt(.26); f = p * np.where(x < .078, 300, 235) * (1 + .03 * np.sin(2 * np.pi * 32 * x)); return np.tanh(formant(saw(f), [(700 * p ** .5, 1), (1350 * p ** .5, .9), (2600 * p ** .5, .4)]) * 5) * np.minimum(1, np.minimum(x / .012, (.26 - x) / .04)) * .6
def horn(p=1): x = tt(.5); return np.tanh(formant(saw(330 * p * (1 + .02 * np.sin(2 * np.pi * 28 * x))), [(900, 1), (1800, .8)]) * 4) * np.minimum(1, np.minimum(x / .02, (.5 - x) / .1)) * .5
def moo(p=1): x = tt(1.15); f = p * (125 + 35 * np.sin(np.pi * np.minimum(1, x * 1.13)) - 22 * x); return np.tanh(formant(saw(f), [(320, 1), (750, .5), (1200, .15)]) * 3) * np.sin(np.pi * np.minimum(1, x / 1.15)) ** .5 * .7
def buzz(p=1): x = tt(.5); f = 175 * p * (1 + .06 * np.sin(2 * np.pi * 5.3 * x)); return np.tanh(formant(saw(f), [(500, 1), (1100, .8), (2300, .5)]) * (1 + .4 * np.sin(2 * np.pi * 42 * x)) * 4) * np.minimum(1, np.minimum(x / .05, (.5 - x) / .08)) * .4
def roar(p=1): x = tt(1.); return np.tanh(formant(saw(p * (95 + 40 * np.sin(np.pi * x) + 9 * np.sin(2 * np.pi * 27 * x))), [(300, 1), (700, .8), (1300, .4)]) * 5) * np.minimum(1, np.minimum(x / .04, (1 - x) / .3)) * .7
def hum(p=1): x = tt(.45); return np.tanh(formant(saw(120 * p * (1 - .25 * x / .45)), [(330, 1), (700, .4)]) * 3) * np.sin(np.pi * x / .45) * .5
def breath(p=1): x = tt(1.1); return noise(1.1, 90 * p, 700 * p) * np.sin(np.pi * x / 1.1) ** 2 + swell(70, 48, 1.1) * .5
def giggle(p=1): return layer(*((q * .11, swell(500 * p * (1.5 - .12 * q), 900 * p * (1.5 - .12 * q), .16)) for q in range(4)))
def scream(p=1): x = tt(1.); return np.tanh(formant(saw(640 * p * (1 + .25 * np.minimum(1, x / .15)) * (1 + .035 * np.sin(2 * np.pi * 7 * x))), [(900, 1), (1500, .9), (3000, .4)]) * 3) * np.minimum(1, np.minimum(x / .05, (1 - x) / .3)) * .5
def screams(p=1): return layer(*((q * .05, scream(p * s) * .45) for q, s in enumerate((.62, .8, 1., 1.25, 1.5))))
def running(p=1): return layer(*((q * .09, thump(p * (1.5 + .4 * (q % 4))) * .7) for q in range(12)))
def crowd(p=1):
    x = tt(1.6); y = sum(formant(saw(p * f * (1 + .05 * np.sin(2 * np.pi * (3 + k * .4) * x + k)) * (1 + .15 * np.sin(np.pi * x / 1.6))), [(750, 1), (1250, .7)]) for k, f in enumerate((190, 235, 260, 310, 350, 410)))
    return np.tanh(y / 3 + noise(1.6, 600, 2600) * .25) * np.minimum(1, x / .12) * np.minimum(1, (1.6 - x) / .7)
SFX = {f.__name__: f for f in (pop, ding, tick, whoosh, thump, step, smash, crash, glass, creak, scratch, boing, hop, grow, fall, glow, power_down, splash, bubble, bite, sad, fanfare, shimmer, sting, heartbeat, gong, firework, thunder, zap, wind, honk, horn, moo, buzz, roar, hum, breath, giggle, scream, screams, running, crowd)}
if "--list" in sys.argv: print("moods:", ", ".join(MOODS)); print("effects:", ", ".join(SFX)); sys.exit()

# ---- the reel
CFG = json.load(open("story/reel.json")); TOTAL = json.load(open("src/town/total.json"))["total"]; N = TOTAL * SR // FPS
L = {}
for w in json.load(open("src/town/words.json")): L.setdefault(w["line"], []).append(w)
def at(ref):
    m = re.fullmatch(r"(?:(\d+):(\d+|end)|(end))([+-]\d+)?", ref)
    if not m: sys.exit(f'reel.json: bad time "{ref}"')
    l, i, end, d = m.groups()
    if end: f = TOTAL
    else:
        ws = L.get(int(l)) or sys.exit(f'reel.json: "{ref}": the script has lines 0 to {len(L) - 1}')
        if i != "end" and int(i) >= len(ws): sys.exit(f'reel.json: "{ref}": line {l} is ' + " ".join(f"{k}={w['w']}" for k, w in enumerate(ws)))
        f = round((ws[-1]["e"] if i == "end" else ws[int(i)]["s"]) * FPS)
    return (f + int(d or 0)) / FPS
bus = lambda: np.zeros((N, 2))
def put(b, s, t, g=1, pan=0):
    i = max(0, int(t * SR)); e = min(N, i + len(s))
    if i < N: b[i:e, 0] += s[:e - i] * g * min(1, 1 - pan); b[i:e, 1] += s[:e - i] * g * min(1, 1 + pan)
v = np.zeros(N); y, _ = sf.read("story/voice/voice_t.wav"); v[:min(N, len(y))] = y[:N]
music, sfx, cues = bus(), bus(), []
marks = sorted((at(t), m) for t, m in CFG.get("music", [["0:0", "party"]])); hushes = [(at(a), at(b)) for a, b in CFG.get("hush", [])]
for _, m in marks:
    if m not in MOODS: sys.exit(f'reel.json: no mood "{m}". Known: {", ".join(MOODS)}')
gate = np.ones(N); B = 60 / CFG.get("bpm", 112)
for a, b in hushes:  # stop dead: also cut the tails of notes already ringing
    i, j, k = max(0, int(a * SR)), min(N, int(b * SR)), int(.03 * SR); gate[i:j] = 0; gate[max(0, i - k):i] = np.linspace(1, 0, k)[-len(gate[max(0, i - k):i]):] if i else gate[:0]
for b in range(int(TOTAL / FPS / B)):
    t = b * B
    if t > TOTAL / FPS - .8 or any(x <= t < z for x, z in hushes): continue
    MOODS[([m for x, m in marks if x <= t + .02] or [marks[0][1]])[-1]](lambda s, t, g=1, pan=0: put(music, s, t, g, pan), b, t, B)
music *= gate[:, None]
for ref, name, g, *o in CFG.get("sfx", []):
    if name not in SFX: sys.exit(f'reel.json: no effect "{name}". Known: {", ".join(SFX)}')
    put(sfx, SFX[name](o[1] if len(o) > 1 else 1), at(ref), g, o[0] if o else 0); cues.append((at(ref), name))

act = uniform_filter1d(maximum_filter1d((np.abs(v) > .02).astype(float), int(.25 * SR)), int(.12 * SR))
duck = 10 ** ((-2 - 6.5 * act) / 20); fade = np.ones(N); fade[-SR // 4:] = np.linspace(1, 0, SR // 4)
sfx = np.tanh(sfx * .6) / .6 * (10 ** (-5 * act / 20))[:, None]  # effects step back under words
Path("audio").mkdir(exist_ok=True)
sf.write("audio/mix_raw.wav", (v[:, None] + music * (duck * fade)[:, None] * .8 + sfx * .5) * .7, SR, subtype="FLOAT")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "audio/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-2.5:LRA=11", "-ar", "48000", "audio/mix.wav"], check=True)
open("audio/cues.md", "w").write("time     event\n" + "".join(f"{t:6.2f}s  {n}\n" for t, n in sorted(cues)))
for l, ws in L.items():
    a, b = int(ws[0]["s"] * SR), int(ws[-1]["e"] * SR); d = 20 * np.log10(np.std(v[a:b]) / (np.std(sfx[a:b]) * .5 + 1e-6))
    if d < 6: print(f"line {l}: effects are only {d:.0f} dB under the voice, turn them down")
print(f"sound: {len(cues)} effects, moods {', '.join(m for _, m in marks)}")

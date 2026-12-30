"""story/reel.json "post" -> post text (<name>.txt) on stdout. Stops when a rule is broken.
Rules: rule line, question line and hashtags sit on three lines in a row; exactly 5 tags, #fyp first, #roblox second; YouTube title up to 100 characters."""
import json, sys
p = json.load(open("story/reel.json", encoding="utf-8")).get("post") or sys.exit('reel.json: "post" is missing')
tags = ["#" + t.lstrip("#").lower() for t in p.get("tags", [])]; bad = []
for k in ("rule", "question", "title"):
    if not p.get(k, "").strip(): bad.append(f'"{k}" is empty')
    elif "\n" in p[k]: bad.append(f'"{k}" must be one line')
if tags[:2] != ["#fyp", "#roblox"]: bad.append("the first two tags must be fyp and roblox")
if len(tags) != 5 or len(set(tags)) != 5: bad.append(f"use exactly 5 different tags, not {len(set(tags))}")
if any(not t[1:].isalnum() for t in tags): bad.append("tags may only hold letters and numbers")
if len(p.get("title", "")) > 100: bad.append(f"the YouTube title has {len(p['title'])} characters, the limit is 100")
if bad: sys.exit("reel.json post: " + "; ".join(bad))
cap = lambda n: f"{p['rule']}\n{p['question']}\n{' '.join(tags[:n])}"
sys.stdout.reconfigure(encoding="utf-8")
print(f"INSTAGRAM, TIKTOK, FACEBOOK\n\n{cap(5)}\n\n----------\nYOUTUBE SHORTS\n\nTitle: {p['title']}\n\nDescription:\n{cap(3)}")

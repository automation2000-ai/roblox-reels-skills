// node render.mjs film [browsers]           all frames -> out/frames (keeps finished frames while the picture code is the same)
// node render.mjs stills [prefix] [width]   one still per shot
// node render.mjs at <ref,ref> <prefix> [width]   refs like 0:4+6, 7:end or frame numbers
// node render.mjs check                      story mistakes and shot lengths, no pictures
import { build } from "esbuild"; import { createRequire } from "module"; import { execSync } from "child_process"; import { createHash } from "crypto"; import fs from "fs"; import os from "os";
const load = () => { for (const r of [import.meta.url, execSync("npm root -g").toString().trim() + "/"]) try { return createRequire(r)("playwright"); } catch {} throw new Error("Playwright not found: npm i -g playwright && npx playwright install chromium"); };
const { chromium } = load(), [mode = "stills", ...a] = process.argv.slice(2), film = mode === "film";
const width = film ? 1080 : Number((mode === "at" ? a[2] : a[1]) ?? 540), height = Math.round((width * 16) / 9), tag = film ? "film" : `s${process.pid}`;
fs.mkdirSync("out/frames", { recursive: true });
await build({ entryPoints: ["src/film.ts"], bundle: true, outfile: `out/${tag}.js`, loader: { ".woff2": "dataurl" }, logLevel: "error" });
fs.writeFileSync(`out/${tag}.html`, `<script src=${tag}.js></script>`);
const browsers = [], errors = [], t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + "s";
const open = async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); browsers.push(b);
  const p = await b.newPage(); p.on("pageerror", (e) => errors.push(e.message)); await p.goto(`file://${process.cwd()}/out/${tag}.html`);
  if (errors.length) throw new Error(errors[0]);
  const info = await p.evaluate(([w, h]) => boot(w, h), [width, height]); if (info.problems.length) throw new Error("story.ts:\n  " + info.problems.join("\n  ")); return [p, info];
};
const save = (u, f) => { fs.writeFileSync(f + ".part", Buffer.from(u.slice(23), "base64")); fs.renameSync(f + ".part", f); };
let code = 0;
try {
  if (film) {
    const key = createHash("sha256").update(fs.readFileSync("out/film.js")).digest("hex");
    if ((fs.existsSync("out/frames.key") ? fs.readFileSync("out/frames.key", "utf8") : "") !== key) { fs.rmSync("out/frames", { recursive: true }); fs.mkdirSync("out/frames"); fs.writeFileSync("out/frames.key", key); }
    let next = 0;
    await Promise.all(Array.from({ length: Number(a[0] ?? Math.max(1, os.cpus().length)) }, async () => {
      const [p, { total }] = await open();
      while (next < total) { const f = next++, o = `out/frames/${String(f).padStart(4, "0")}.jpg`; if (fs.existsSync(o)) continue; save(await p.evaluate((f) => shoot(f), f), o); if (f % 150 === 0) console.log(`frame ${f}/${total} ${secs()}`); }
    }));
    console.log("frames done", secs());
  } else {
    const [p, { shots, total }] = await open(), len = shots.map(([s], i) => ((shots[i + 1]?.[0] ?? total) - s) / 30);
    console.log(shots.map(([s, n], i) => `${s}:${n}(${len[i].toFixed(1)}s)`).join(" ")); console.log(`${total} frames, ${(total / 30).toFixed(1)} s, ${shots.length} shots, mean ${(total / 30 / shots.length).toFixed(2)} s`);
    if (mode !== "check") {
      const fr = mode === "at" ? await p.evaluate((r) => r.map((x) => frameAt(/^\d+$/.test(x) ? +x : x)), a[0].split(",")) : shots.map(([s], i) => Math.round(s + ((shots[i + 1]?.[0] ?? total) - s) * 0.62)), pre = (mode === "at" ? a[1] : a[0]) ?? "out/still_";
      for (const f of fr) save(await p.evaluate((f) => shoot(f, 0.92), f), `${pre}${String(f).padStart(4, "0")}.jpg`);
      console.log(fr.length, "stills", secs());
    }
  }
} catch (e) { console.error(String(errors[0] ?? e.message)); code = 1; }
await Promise.all(browsers.map((b) => b.close())); if (!film) for (const x of ["js", "html"]) fs.rmSync(`out/${tag}.${x}`, { force: true });
process.exit(code);

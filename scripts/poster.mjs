// Grabs frames from a clip: a poster for the site, or a strip of frames to look at.
// node scripts/poster.mjs <clip.mp4> <out.webp|out.png> <second> [second ...]
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";

const [src, out, ...times] = process.argv.slice(2);
if (!src || !out || !times.length) throw new Error("usage: poster.mjs <clip.mp4> <out> <second> [second ...]");
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME });
const page = await browser.newPage();
const b64 = await page.evaluate(
  async ({ data, times, type }) => {
    const v = document.createElement("video");
    v.muted = true;
    v.src = URL.createObjectURL(await (await fetch(`data:video/mp4;base64,${data}`)).blob());
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error("cannot decode the clip")); });
    const w = v.videoWidth, h = v.videoHeight;
    const c = new OffscreenCanvas(w * times.length, h);
    const g = c.getContext("2d");
    for (const [i, t] of times.entries()) {
      v.currentTime = Math.min(t, v.duration - 0.05);
      await new Promise((ok) => (v.onseeked = ok));
      g.drawImage(v, i * w, 0);
    }
    const buf = new Uint8Array(await (await c.convertToBlob({ type, quality: 0.8 })).arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  },
  { data: readFileSync(src).toString("base64"), times: times.map(Number), type: out.endsWith(".png") ? "image/png" : "image/webp" },
);
writeFileSync(out, Buffer.from(b64, "base64"));
console.log(out);
await browser.close();

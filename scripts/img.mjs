// Resizes a source image to a WebP for the site, with the browser's own encoder
// (no image library is installed). Usage: node scripts/img.mjs <src> <out.webp> <width> [quality]
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";

const [src, out, width, quality = "0.8"] = process.argv.slice(2);
if (!src || !out || !width) throw new Error("usage: img.mjs <src> <out.webp> <width> [quality]");
const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" }[extname(src).toLowerCase()];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME });
const page = await browser.newPage();
const data = await page.evaluate(
  async ({ b64, mime, width, quality }) => {
    const bmp = await createImageBitmap(await (await fetch(`data:${mime};base64,${b64}`)).blob());
    const w = Math.min(width, bmp.width);
    const h = Math.round((bmp.height * w) / bmp.width);
    const c = new OffscreenCanvas(w, h);
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(bmp, 0, 0, w, h);
    const buf = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality })).arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { b64: btoa(s), w, h };
  },
  { b64: readFileSync(src).toString("base64"), mime, width: Number(width), quality: Number(quality) },
);
writeFileSync(out, Buffer.from(data.b64, "base64"));
console.log(`${out} ${data.w}x${data.h} ${(Buffer.from(data.b64, "base64").length / 1024).toFixed(0)} KB`);
await browser.close();

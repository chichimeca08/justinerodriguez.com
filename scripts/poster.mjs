// Screenshots the live scene from the aisle into public/scene/poster.jpg, so the
// opening still matches the scene it fades into. Run after every bake, then rebuild.
// Usage: node scripts/poster.mjs [base]
import { chromium } from "playwright";
const base = (process.argv[2] ?? "http://localhost:4321").replace(/\/$/, "");
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForSelector(".stage.is-ready", { timeout: 60000 });
await page.waitForTimeout(3000);
await page.locator(".stage-canvas").screenshot({ path: "public/scene/poster.jpg", type: "jpeg", quality: 80 });
await browser.close();
console.log("wrote public/scene/poster.jpg");

// Screenshots of the page at each stop, for looking at.
// node scripts/look.mjs [desktop|tablet|phone] [base url]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const size = process.argv[2] ?? "desktop";
const base = process.argv[3] ?? "http://localhost:4321/";
const view = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, phone: { width: 390, height: 844 } }[size];
mkdirSync(".shots", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME });
const page = await browser.newPage({ viewport: view, deviceScaleFactor: 1, hasTouch: size !== "desktop", isMobile: size === "phone" });
await page.goto(base, { waitUntil: "networkidle" });
if (size === "desktop") await page.mouse.move(view.width * 0.7, view.height * 0.3);
const snap = async (name) => { await page.waitForTimeout(900); await page.screenshot({ path: `.shots/look-${size}-${name}.png` }); };
await snap("0-hero");
const h = view.height;
await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), h * 0.55); await snap("1-dive");
await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), h * 1.55); await snap("2-creed");
for (const id of ["work", "moverse-es-la-meta", "love-language-lessons", "art-of-waiting", "factory-of-emotions", "awards", "about", "contact"]) {
  await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: "instant" }), id);
  await snap(id);
  if (id.includes("-")) { await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), h * 0.9); await snap(id + "-b"); }
}
await browser.close();

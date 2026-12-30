// Screenshots of the live scene for looking at: the aisle, walked up, and each thing picked.
// Usage: node scripts/look.mjs [base] [desktop|phone]   (default http://localhost:4321 desktop)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = (process.argv[2] ?? "http://localhost:4321").replace(/\/$/, "");
const phone = process.argv[3] === "phone";
mkdirSync(".shots", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.error("page error:", e.message));
page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
const tag = phone ? "phone" : "desktop";
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForSelector(".stage.is-ready", { timeout: 60000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: `.shots/look-${tag}-0-aisle.png` });
await page.click(".intro-enter");
await page.waitForTimeout(4000);
await page.screenshot({ path: `.shots/look-${tag}-1-home.png` });
if (phone) {
  await page.click(".stop-next");
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `.shots/look-${tag}-1-house.png` });
}
const n = await page.locator(".spot:not([hidden])").count();
console.log("markers in view:", n);
for (const only of (process.argv[4] ?? "art-of-waiting,about").split(",")) {
  const title = await page.evaluate((id) => id, only);
  const spot = page.locator(".spot", { hasText: { "art-of-waiting": "Art of Waiting", about: "Justine", awards: "Awards", contact: "Contact", experience: "Experience", "love-language-lessons": "Love Language", "factory-of-emotions": "Factory" }[title] }).first();
  if (await spot.isHidden()) { if (phone) { await page.click(".stop-prev"); await page.waitForTimeout(2500); } }
  await spot.click({ force: true });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `.shots/look-${tag}-2-${only}.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(2500);
}
await browser.close();

// Screenshots of the scene for looking at: the eye, the rush, each stop, one opened.
// node scripts/look.mjs [desktop|tablet|phone] [base url]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const size = process.argv[2] ?? "desktop";
const base = process.argv[3] ?? "http://localhost:4321/";
const view = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, phone: { width: 390, height: 844 } }[size];
mkdirSync(".shots", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME, args: ["--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: view, deviceScaleFactor: 1, hasTouch: size !== "desktop", isMobile: size === "phone" });
page.on("pageerror", (e) => console.log("ERROR", String(e)));
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text()));
const snap = async (name, wait = 1200) => { await page.waitForTimeout(wait); await page.screenshot({ path: `.shots/look-${size}-${name}.png` }); };
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForSelector(".lens.ready");
if (size === "desktop") await page.mouse.move(view.width * 0.75, view.height * 0.3);
await snap("0-door", 2000);
await page.locator(".lens-enter").click();
await snap("1-rush", 900);
await page.waitForSelector('.lens[data-lens="room"]');
await snap("2-wake-a", 550); await snap("2-wake-b", 600); await snap("2-wake-c", 800);
await snap("2-arrive", 3500);
const stops = process.argv[4] ? [] : await page.locator(".lens-stops button").evaluateAll((b) => b.map((x) => x.dataset.stop));
for (const [i, id] of stops.entries()) {
  await page.locator(`.lens-stops button[data-stop="${id}"]`).click();
  await snap(`3-${i}-${id}`, 2600);
}
if (size === "desktop") { await page.mouse.move(view.width * 0.3, view.height * 0.35); await snap("4-light-aside", 1500); }
await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp"); await snap("4-up", 2200);
for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown"); await snap("4-down", 2200);
for (const id of (process.argv[4] ?? "moverse-es-la-meta,art-of-waiting,love-language-lessons,factory-of-emotions,coronate-con-spartan,linking-worlds,de-carretera,r-3000").split(",")) {
  await page.locator(`.lens-stops button[data-stop="${id}"]`).click();
  await page.waitForSelector(`.lens-stops button[data-stop="${id}"][aria-current]`);
  await page.locator(".lens-open").click();
  await page.waitForSelector('.lens[data-lens="case"]');
  const n = Number((await page.waitForFunction(() => document.querySelector(".lens-count").textContent.split("/")[1]?.trim())).toString());
  for (let i = 0; i < n; i++) { await snap(`5-${id}-${i}`, 2400); await page.locator(".lens-next").click(); }
  await page.keyboard.press("Escape");
  await page.waitForSelector('.lens[data-lens="room"]');
  await page.waitForTimeout(900);
}
await browser.close();

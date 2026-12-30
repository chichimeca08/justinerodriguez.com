// The check. Builds nothing: run `npm run build` and `npm run preview` first.
// Loads the plain page in English and Spanish at desktop, tablet and phone
// sizes, with JavaScript on and off, by mouse, keyboard and touch. Writes
// screenshots to .shots/ and exits non-zero on any failure.
// Usage: node scripts/check.mjs [base]   (default http://localhost:4321)
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const base = (process.argv[2] ?? "http://localhost:4321").replace(/\/$/, "");
const BUDGET = 200 * 1024; // plain page, everything it loads
mkdirSync(".shots", { recursive: true });
const fails = [];
const fail = (where, msg) => { fails.push(`${where}: ${msg}`); console.error(`FAIL ${where}: ${msg}`); };

const sizes = [
  ["desktop", { width: 1440, height: 900 }, false],
  ["tablet", { width: 820, height: 1180 }, true],
  ["phone", { width: 390, height: 844 }, true],
];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined });

for (const lang of ["en", "es"]) {
  for (const [name, viewport, touch] of sizes) {
    for (const js of [true, false]) {
      const where = `${lang}/${name}/${js ? "js" : "nojs"}`;
      const ctx = await browser.newContext({ viewport, hasTouch: touch, javaScriptEnabled: js, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      let bytes = 0;
      page.on("response", async (r) => { try { bytes += (await r.body()).length; } catch {} });
      page.on("pageerror", (e) => fail(where, `page error: ${e.message}`));
      page.on("requestfailed", (r) => fail(where, `request failed: ${r.url()}`));
      page.on("request", (r) => { if (!r.url().startsWith(base)) fail(where, `third-party request: ${r.url()}`); });
      const res = await page.goto(base + (lang === "en" ? "/" : "/es/"), { waitUntil: "networkidle" });
      if (!res || res.status() !== 200) fail(where, `status ${res && res.status()}`);

      // Scroll through so lazy images load and count toward the budget.
      const h = await page.locator("body").evaluate((b) => b.scrollHeight);
      for (let y = 0; y < h; y += viewport.height) { await page.mouse.wheel(0, viewport.height); await page.waitForTimeout(60); }
      await page.waitForLoadState("networkidle");

      const html = await page.content();
      if ((await page.locator("html").getAttribute("lang")) !== lang) fail(where, "wrong lang attribute");
      if ((await page.locator("h1").count()) !== 1) fail(where, "expected exactly one h1");
      if (!(await page.locator("h1").innerText()).toLowerCase().includes("justine rodriguez")) fail(where, "h1 is not her name");
      for (const bad of ["undefined", "[object Object]", "NaN"]) if (html.includes(bad)) fail(where, `page contains "${bad}"`);
      // No phone number, ever: nothing shaped like one, and no tel: links.
      const words = await page.locator("body").innerText();
      if (/(\+?\d[\s().-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(words) || html.includes("tel:")) fail(where, "something shaped like a phone number is on the page");
      for (const id of ["work", "awards", "about", "experience", "contact"]) if ((await page.locator(`#${id}`).count()) !== 1) fail(where, `missing section #${id}`);
      if ((await page.locator("#work .card").count()) < 3) fail(where, "fewer than 3 projects");
      if ((await page.locator("img:not([alt])").count()) > 0) fail(where, "image without alt");
      if (js) {
        const m = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          broken: [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src),
          cookies: document.cookie,
          stored: localStorage.length + sessionStorage.length,
          small: [...document.querySelectorAll("nav a, .btn, .links a")].filter((a) => a.getBoundingClientRect().height < 24).length,
        }));
        if (m.overflow) fail(where, "horizontal overflow");
        if (m.broken.length) fail(where, `broken images: ${m.broken.join(", ")}`);
        if (m.cookies || m.stored) fail(where, "something was stored");
        if (m.small) fail(where, `${m.small} tap targets under 24px tall`);
      }
      if (bytes > BUDGET) fail(where, `page weight ${(bytes / 1024).toFixed(0)} KB is over 200 KB`);

      await page.evaluate(() => scrollTo(0, 0)).catch(() => page.mouse.wheel(0, -1e6));
      await page.waitForTimeout(150);
      await page.screenshot({ path: `.shots/${lang}-${name}-${js ? "js" : "nojs"}-fold.png` });
      if (js) await page.screenshot({ path: `.shots/${lang}-${name}-full.png`, fullPage: true });

      // Keyboard: first Tab lands on the skip link, Enter moves focus to main.
      if (js && name === "desktop") {
        await page.keyboard.press("Tab");
        if (!(await page.evaluate(() => document.activeElement?.classList.contains("skip")))) fail(where, "first Tab is not the skip link");
        await page.keyboard.press("Enter");
        if ((await page.evaluate(() => location.hash)) !== "#main") fail(where, "skip link did not go to #main");
        let seen = 0;
        for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); if (await page.evaluate(() => document.activeElement?.matches(".links a"))) seen++; }
        if (seen < 3) fail(where, "contact links not reachable by keyboard");
      }
      // Language switch: click with the mouse, tap on touch screens. Works with JS off too.
      const sw = page.locator("nav .lang");
      if (touch) await sw.tap(); else await sw.click();
      await page.waitForLoadState("networkidle");
      const want = lang === "en" ? "es" : "en";
      if ((await page.locator("html").getAttribute("lang")) !== want) fail(where, "language switch did not switch");
      console.log(`ok   ${where}  ${(bytes / 1024).toFixed(0)} KB`);
      await ctx.close();
    }
  }
}
await browser.close();

// Both pages must come from the same data file: same ids in both languages.
try {
  const ids = (f) => [...readFileSync(f, "utf8").matchAll(/ id="([^"]+)"/g)].map((m) => m[1]).join(",");
  if (ids("dist/index.html") !== ids("dist/es/index.html")) fail("build", "English and Spanish pages have different ids");
} catch (e) { fail("build", `could not read dist: ${e.message}`); }

if (fails.length) { console.error(`\n${fails.length} FAILURE(S)`); process.exit(1); }
console.log("\nAll checks passed.");

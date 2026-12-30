// The check. Builds nothing: run `npm run build` and `npm run preview` first.
// 1. The plain page (?plain, and JavaScript off) in English and Spanish at desktop,
//    tablet and phone sizes, by mouse, keyboard and touch.
// 2. The 3D scene at the same sizes: in, pick, back, back out, in again, text
//    version and back, by mouse, keyboard and touch.
// Writes screenshots to .shots/ and exits non-zero on any failure.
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
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

for (const lang of ["en", "es"]) {
  for (const [name, viewport, touch] of sizes) {
    for (const js of [true, false]) {
      const where = `${lang}/${name}/${js ? "js" : "nojs"}`;
      const ctx = await browser.newContext({ viewport, hasTouch: touch, javaScriptEnabled: js, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      let bytes = 0;
      let measuring = true; // stops before the language switch, which lands on the 3D scene
      page.on("response", async (r) => { if (measuring) try { bytes += (await r.body()).length; } catch {} });
      page.on("pageerror", (e) => fail(where, `page error: ${e.message}`));
      page.on("requestfailed", (r) => measuring && fail(where, `request failed: ${r.url()}`));
      page.on("request", (r) => { if (measuring && !r.url().startsWith(base)) fail(where, `third-party request: ${r.url()}`); });
      const res = await page.goto(base + (lang === "en" ? "/" : "/es/") + "?plain", { waitUntil: "networkidle" });
      if (await page.locator(".stage").count()) fail(where, "?plain still started the 3D scene");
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
      measuring = false;
      const sw = page.locator("nav .lang");
      if (touch) await sw.tap(); else await sw.click();
      await page.waitForLoadState("domcontentloaded");
      const want = lang === "en" ? "es" : "en";
      if ((await page.locator("html").getAttribute("lang")) !== want) fail(where, "language switch did not switch");
      console.log(`ok   ${where}  ${(bytes / 1024).toFixed(0)} KB`);
      await ctx.close();
    }
  }
}
// ---------------------------------------------------------------- the 3D scene
const SCENE_BUDGET = 8 * 1024 * 1024;
for (const [name, viewport, touch] of [...sizes, ["phone-sideways", { width: 844, height: 390 }, true]]) {
  const where = `scene/${name}`;
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  let bytes = 0;
  // blob: responses are the model's own textures being unpacked, not new downloads
  page.on("response", async (r) => { if (!r.url().startsWith("blob:")) try { bytes += (await r.body()).length; } catch {} });
  page.on("pageerror", (e) => fail(where, `page error: ${e.message}`));
  page.on("requestfailed", (r) => fail(where, `request failed: ${r.url()}`));
  page.on("request", (r) => { if (!r.url().startsWith(base) && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) fail(where, `third-party request: ${r.url()}`); });
  const press = (sel) => (touch ? page.locator(sel).first().tap() : page.locator(sel).first().click());
  const level = () => page.locator(".stage").getAttribute("data-level");
  const settle = () => page.waitForTimeout(1800);
  try {
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.waitForSelector(".stage.is-ready", { timeout: 90000 });
    if (bytes > SCENE_BUDGET) fail(where, `scene is ${(bytes / 1048576).toFixed(1)} MB before it is interactive, over 8 MB`);
    if ((await level()) !== "0") fail(where, "did not start at the aisle");
    if (!(await page.locator(".intro-name").innerText()).toLowerCase().includes("justine rodriguez")) fail(where, "her name is not on the opening view");
    await settle();
    await page.screenshot({ path: `.shots/scene-${name}-0-aisle.png` });

    // in
    await press(".intro-enter");
    await settle();
    if ((await level()) !== "1") fail(where, "the way in did not work");
    const spots = await page.locator(".spot:not([hidden])").count();
    if (spots < 1) fail(where, "no markers in view after walking up");
    await page.screenshot({ path: `.shots/scene-${name}-1-home.png` });

    const tall = viewport.height > viewport.width * 1.15;
    if (tall) {
      // upright screens: fixed views, moved between by arrow buttons and by swiping
      if (await page.locator(".hud-stops").isHidden()) fail(where, "no view buttons on an upright screen");
      const before = await page.locator(".stop-name").innerText();
      await press(".stop-next");
      await settle();
      if ((await page.locator(".stop-name").innerText()) === before) fail(where, "the next-view button did nothing");
      await page.screenshot({ path: `.shots/scene-${name}-1-house.png` });
    } else if (spots < 7) fail(where, `only ${spots} of 7 markers in view on a wide screen`);
    // nothing on top of the picture may spill out of the window
    const spill = await page.evaluate(() => [...document.querySelectorAll(".stage button:not([hidden]), .stage a, .caption:not([hidden])")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).length);
    if (spill) fail(where, `${spill} controls spill out of the window`);

    // pick: every marker is a real button
    const spot = page.locator(".spot:not([hidden])").last();
    const label = await spot.innerText();
    if (touch) await spot.tap(); else await spot.click();
    await settle();
    if ((await level()) !== "2" || (await page.locator(".caption").isHidden())) fail(where, "picking a marker did not open its caption");
    else if (!(await page.locator(".caption h2").innerText()).includes(label.trim())) fail(where, "caption does not match the marker picked");
    await page.screenshot({ path: `.shots/scene-${name}-2-item.png` });
    const cap = await page.locator(".caption").boundingBox();
    if (!cap || cap.x < 0 || cap.y < 0 || cap.x + cap.width > viewport.width + 1 || cap.y + cap.height > viewport.height + 1) fail(where, "the caption does not fit in the window");

    // a stray tap or click never throws the visitor out
    if (touch) await page.touchscreen.tap(viewport.width - 30, Math.round(viewport.height * 0.3)); else await page.mouse.click(viewport.width - 30, Math.round(viewport.height * 0.3));
    await page.waitForTimeout(300);
    if ((await level()) !== "2") fail(where, "a stray tap left the item");

    // back, one level at a time; then in again
    await press(".hud-back");
    await settle();
    if ((await level()) !== "1") fail(where, "back did not step back one level");
    await press(".hud-back");
    await settle();
    if ((await level()) !== "0") fail(where, "back did not return to the aisle");
    await press(".intro-enter");
    await settle();
    if ((await level()) !== "1") fail(where, "could not get back in");

    if (!touch) {
      // keyboard: Tab to a marker, Enter picks it, arrows move on, Escape steps back twice
      await page.keyboard.press("Tab");
      const onSpot = await page.evaluate(() => document.activeElement?.classList.contains("spot") || document.activeElement?.classList.contains("hud-back"));
      if (!onSpot) fail(where, "keyboard focus is not in the scene after walking up");
      await page.locator(".spot:not([hidden])").first().focus();
      await page.keyboard.press("Enter");
      await settle();
      if ((await level()) !== "2") fail(where, "Enter on a marker did not pick it");
      const first = await page.locator(".caption h2").innerText();
      await page.keyboard.press("ArrowRight");
      await settle();
      if ((await page.locator(".caption h2").innerText()) === first) fail(where, "arrow key did not move to the next thing");
      await page.keyboard.press("Escape");
      await settle();
      if ((await level()) !== "1") fail(where, "Escape did not step back one level");
      // scrolling steps back too
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await page.mouse.wheel(0, 300);
      await settle();
      if ((await level()) !== "0") fail(where, "scrolling did not step back");
      await page.keyboard.press("Enter").catch(() => {});
      await press(".intro-enter").catch(() => {});
      await settle();
      if ((await level()) !== "1") fail(where, "could not get back in after scrolling out");
    }

    // text version and back; nothing stored
    await press(".hud-text");
    await page.waitForTimeout(400);
    if (!(await page.locator("#work").isVisible()) || (await page.locator(".stage").isVisible())) fail(where, "text version did not show the plain page");
    await press(".return-scene");
    await page.waitForTimeout(600);
    if (!(await page.locator(".stage").isVisible())) fail(where, "could not return from the text version");
    const stored = await page.evaluate(() => document.cookie.length + localStorage.length + sessionStorage.length);
    if (stored) fail(where, "something was stored");
    console.log(`ok   ${where}  ${(bytes / 1048576).toFixed(1)} MB`);
  } catch (e) {
    fail(where, e.message.split("\n")[0]);
    await page.screenshot({ path: `.shots/scene-${name}-error.png` }).catch(() => {});
  }
  await ctx.close();
}
{
  // Spanish scene, and the people who must get the plain page instead
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(base + "/es/", { waitUntil: "networkidle" });
  await page.waitForSelector(".stage.is-ready", { timeout: 90000 }).catch(() => fail("scene/es", "Spanish scene did not load"));
  if (!(await page.locator(".intro-enter").innerText()).includes("Abrir")) fail("scene/es", "Spanish scene is not in Spanish");
  await ctx.close();
  const calm = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const p2 = await calm.newPage();
  await p2.goto(base + "/", { waitUntil: "networkidle" });
  if (await p2.locator(".stage").count()) fail("scene/reduced-motion", "reduced motion still got the 3D scene");
  if (!(await p2.locator("#work").isVisible())) fail("scene/reduced-motion", "plain page is not showing");
  await calm.close();
  console.log("ok   scene/es, scene/reduced-motion");
}
await browser.close();

// Both pages must come from the same data file: same ids in both languages.
try {
  const ids = (f) => [...readFileSync(f, "utf8").matchAll(/ id="([^"]+)"/g)].map((m) => m[1]).join(",");
  if (ids("dist/index.html") !== ids("dist/es/index.html")) fail("build", "English and Spanish pages have different ids");
} catch (e) { fail("build", `could not read dist: ${e.message}`); }

if (fails.length) { console.error(`\n${fails.length} FAILURE(S)`); process.exit(1); }
console.log("\nAll checks passed.");

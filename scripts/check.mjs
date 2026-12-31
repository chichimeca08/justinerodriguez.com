// The check. Builds nothing: run it against `npm run preview` (port 4321).
// Both languages, three sizes, JavaScript on and off, by mouse, keyboard and touch.
// The text version is opened with ?plain; the 3D scene is what a visitor gets otherwise.
// Exits non-zero on any failure. Screenshots go to .shots/; look at them.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:4321";
const sizes = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  phone: { width: 390, height: 844 },
};
const CASES = ["moverse-es-la-meta", "art-of-waiting", "love-language-lessons", "factory-of-emotions", "coronate-con-spartan", "linking-worlds", "de-carretera", "r-3000"];
const BUDGET = 200 * 1024; // the text version: what loads before the visitor scrolls
const SCENE = 8 * 1024 * 1024; // the scene: everything fetched before it can be entered
mkdirSync(".shots", { recursive: true });

let failed = 0;
const ok = (pass, what) => { if (!pass) failed++; console.log(`${pass ? "  ok  " : "  FAIL"} ${what}`); };

const browser = await chromium.launch({ executablePath: process.env.PW_CHROME, args: ["--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });

async function open(path, size, opts = {}) {
  const ctx = await browser.newContext({
    viewport: sizes[size],
    javaScriptEnabled: opts.js !== false,
    hasTouch: size !== "desktop",
    isMobile: size === "phone",
    reducedMotion: opts.calm ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  const seen = { bytes: 0, pictures: 0, foreign: [], media: [], errors: [] };
  page.on("pageerror", (e) => seen.errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && seen.errors.push(m.text()));
  page.on("response", async (r) => {
    const url = new URL(r.url());
    if (url.protocol === "data:" || url.protocol === "blob:") return;
    if (url.origin !== new URL(base).origin) seen.foreign.push(r.url());
    if (/\.(mp4|webm)$/.test(url.pathname)) seen.media.push(url.pathname);
    const size = (await r.body().catch(() => Buffer.alloc(0))).length;
    if (/\.(webp|png|jpe?g)$/.test(url.pathname)) seen.pictures += size; else seen.bytes += size;
  });
  await page.goto(base + path, { waitUntil: "networkidle" });
  return { ctx, page, seen };
}
const jump = (page, id) => page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: "instant" }), id);

for (const [lang, path] of [["en", "/"], ["es", "/es/"]]) {
  for (const size of Object.keys(sizes)) {
    for (const js of [true, false]) {
      const tag = `${lang}/${size}/${js ? "js" : "no-js"}`;
      console.log(`\n${tag}`);
      const { ctx, page, seen } = await open(path + (js ? "?plain" : ""), size, { js });

      // With JavaScript off a browser ignores lazy loading and fetches every picture at
      // once, so there the budget covers the page itself and the pictures are reported.
      const first = seen.bytes + (js ? seen.pictures : 0);
      ok(first < BUDGET, `first load is ${(first / 1024).toFixed(0)} KB, under ${BUDGET / 1024} KB${js ? "" : ` (plus ${(seen.pictures / 1024).toFixed(0)} KB of pictures, all fetched up front)`}`);
      ok(seen.media.length === 0, "no clip is fetched before scrolling");
      ok((await page.locator("h1").innerText()).includes("Justine Rodriguez"), "the heading is her name");
      ok((await page.getAttribute("html", "lang")) === lang, `the page says it is in ${lang}`);
      for (const id of CASES) ok((await page.locator(`article#${id}`).count()) === 1, `case ${id} is on the page`);
      ok((await page.locator(".award").count()) === 11, "eleven awards are listed");
      ok((await page.locator('.contact a[href^="mailto:"]').count()) === 1, "the email link is there");
      ok((await page.locator("img:not([alt]), img[alt='']").count()) === 0, "every picture has a description");
      const text = await page.locator("body").innerText();
      ok(!/\+?\d[\d\s().-]{8,}\d/.test(text.replace(/\b(19|20)\d\d\b/g, "")), "nothing shaped like a phone number");
      ok(text.includes("TODO") || text.includes("PENDIENTE"), "gaps show as visible TODOs");

      // Walk the page top to bottom, as a visitor would.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += sizes[size].height * 0.8) {
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
        await page.waitForTimeout(120);
      }
      await page.waitForLoadState("networkidle");
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "nothing spills sideways");
      ok(await page.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0)), "every picture loaded");
      await page.waitForTimeout(600); // let the last arrivals finish
      const hidden = await page.evaluate(() =>
        [...document.querySelectorAll(".rise, .idx li, .award, .job")]
          .filter((el) => { const s = getComputedStyle(el); return s.opacity === "0" || s.clipPath.includes("100%"); }).length
        + (document.documentElement.classList.contains("js") ? document.querySelectorAll(".shot:not(.in)").length : 0));
      ok(hidden === 0, "nothing is left hidden after reading to the end");
      await jump(page, "contact");
      await page.waitForTimeout(500);
      await page.screenshot({ path: `.shots/check-${lang}-${size}-${js ? "js" : "nojs"}-end.png` });

      ok(seen.foreign.length === 0, `no third-party requests ${seen.foreign.join(" ")}`);
      const kept = js ? await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length) : 0;
      ok(kept === 0 && (await ctx.cookies()).length === 0, "nothing is stored");
      ok(seen.errors.length === 0, `no errors on the page ${seen.errors.join(" | ")}`);
      await ctx.close();
    }

    // ---- motion and input, JavaScript on
    console.log(`\n${lang}/${size}/moving`);
    const { ctx, page } = await open(path + "?plain", size);
    const view = sizes[size];
    await page.screenshot({ path: `.shots/check-${lang}-${size}-top.png` });
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), view.height * 1.05);
    await page.waitForTimeout(300);
    ok(Number(await page.evaluate(() => getComputedStyle(document.querySelector(".hero")).getPropertyValue("--dive"))) > 20, "scrolling dives through the pupil");
    await page.locator(".creed-line").first().scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector(".creed-line").scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(700);
    ok(await page.locator(".creed-line").first().evaluate((el) => el.classList.contains("on")), "the creed lights up line by line");

    await jump(page, "factory-of-emotions");
    await page.locator("#factory-of-emotions video").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    ok(await page.locator("#factory-of-emotions video").evaluate((v) => !v.paused && v.muted && v.currentTime > 0), "the film clip plays, silent, once on screen");
    await jump(page, "awards");
    await page.waitForTimeout(500);
    ok(await page.locator("#factory-of-emotions video").evaluate((v) => v.paused), "and stops when it leaves");

    // Back to the top with the eye that follows you down.
    ok(await page.locator(".watcher").evaluate((el) => getComputedStyle(el).opacity === "1"), "her eye follows down the page");
    if (size === "desktop") await page.locator(".watcher").click(); else await page.locator(".watcher").tap();
    await page.waitForFunction(() => scrollY < 5, null, { timeout: 5000 }).then(() => ok(true, "it leads back to the top"), () => ok(false, "it leads back to the top"));

    // The index, by pointer or finger.
    await jump(page, "work");
    await page.waitForTimeout(400);
    const row = page.locator('.idx a[href="#art-of-waiting"]');
    if (size === "desktop") {
      await row.hover();
      ok(await page.locator(".peek").evaluate((el) => el.classList.contains("on")), "hovering a title shows its picture");
      await row.click();
    } else await row.tap();
    await page.waitForFunction(() => Math.abs(document.getElementById("art-of-waiting").getBoundingClientRect().top) < 8, null, { timeout: 5000 })
      .then(() => ok(true, "picking a title goes to its case"), () => ok(false, "picking a title goes to its case"));

    // Keyboard: skip link first, then on to the language switch.
    await page.goto(base + path + "?plain", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    ok(await page.evaluate(() => document.activeElement?.classList.contains("skip")), "Tab lands on the skip link");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash === "#work", null, { timeout: 3000 }).then(() => ok(true, "Enter skips to the work"), () => ok(false, "Enter skips to the work"));
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.locator(".bar-lang").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL((u) => u.pathname === (lang === "en" ? "/es/" : "/"), { timeout: 5000 }).then(() => ok(true, "the language switch works from the keyboard"), () => ok(false, "the language switch works from the keyboard"));
    await ctx.close();

    // ---- the scene: her eye, the way in, the room, and the way back out
    console.log(`\n${lang}/${size}/scene`);
    {
      const { ctx, page, seen } = await open(path, size);
      const touch = size !== "desktop";
      const press = (q) => (touch ? page.locator(q).tap() : page.locator(q).click());
      const state = (s) => page.waitForSelector(`.lens[data-lens="${s}"]`, { timeout: 15000 }).then(() => true, () => false);
      const lit = (id) => page.waitForSelector(`.lens-stops button[data-stop="${id}"][aria-current]`, { timeout: 15000 }).then(() => true, () => false);
      ok(await page.waitForSelector(".lens.ready", { timeout: 30000 }).then(() => true, () => false), "the eye is up and the way in is ready");
      await page.waitForLoadState("networkidle");
      ok(seen.bytes + seen.pictures < SCENE, `the scene is ${((seen.bytes + seen.pictures) / 1024).toFixed(0)} KB before it can be entered, under ${SCENE / 1024 / 1024} MB`);
      ok(seen.media.length === 0, "no clip is fetched before going in");
      ok(await page.locator("main").isHidden(), "the page is tucked away under the scene");
      ok(await page.locator(".lens-enter").isVisible(), "the way in is a real button");
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `.shots/check-${lang}-${size}-door.png` });

      if (touch) await page.locator(".lens-enter").tap();
      else { await page.locator(".lens-enter").focus(); await page.keyboard.press("Enter"); }
      ok(await state("room"), `going in works by ${touch ? "touch" : "keyboard"}`);
      await page.keyboard.press("ArrowRight");
      ok(await lit("moverse-es-la-meta"), "the arrow key turns to the first case, and the light finds it");
      await press('.lens-stops button[data-stop="factory-of-emotions"]');
      ok(await lit("factory-of-emotions"), "picking a stop turns the eye to it");
      for (let i = 0; i < 60 && !seen.media.includes("/clips/factory.mp4"); i++) await page.waitForTimeout(250);
      ok(seen.media.includes("/clips/factory.mp4"), "its clip is fetched once the light is on it");
      await press(".lens-next");
      ok(await lit("coronate-con-spartan"), "the arrow button turns on to the next stop");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await page.waitForFunction(() => !document.querySelector(".lens-stops [aria-current]"), null, { timeout: 8000 }).then(() => ok(true, "the eye can look up, away from the work"), () => ok(false, "the eye can look up, away from the work"));
      await page.screenshot({ path: `.shots/check-${lang}-${size}-up.png` });
      await press('.lens-stops button[data-stop="art-of-waiting"]');
      ok(await lit("art-of-waiting"), "and back round to another");
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `.shots/check-${lang}-${size}-room.png` });

      // Into the case: her work on the objects it was made for.
      await press(".lens-open");
      ok(await state("case"), "opening a stop steps into its case");
      await page.waitForTimeout(900);
      const pieces = () => page.locator(".lens-count").innerText();
      ok(/^1 \/ \d+$/.test(await pieces()), `the case holds its artifacts (${await pieces()})`);
      await press(".lens-next");
      await press(".lens-next");
      await page.waitForFunction(() => document.querySelector(".lens-count").textContent.startsWith("3"), null, { timeout: 8000 }).then(() => ok(true, "the arrow turns from one artifact to the next"), () => ok(false, "the arrow turns from one artifact to the next"));
      ok((await page.locator(".lens-caption").innerText()).length > 10, "each artifact says what it shows");
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `.shots/check-${lang}-${size}-case.png` });
      await press(".lens-open");
      ok((await state("panel")) && (await page.locator(".lens-sheet h3").first().innerText()).toLowerCase().includes("art of waiting"), "the same case can be read as plain text");
      await page.keyboard.press("Escape");
      ok(await state("case"), "Escape closes the text");
      await page.keyboard.press("Escape");
      ok(await state("room"), "Escape again steps back out to the ring");
      await page.waitForTimeout(900);
      const mid = { x: sizes[size].width / 2, y: sizes[size].height * 0.5 };
      if (touch) await page.touchscreen.tap(mid.x, mid.y); else await page.mouse.click(mid.x, mid.y);
      ok(await state("case"), `${touch ? "tapping" : "clicking"} the lit work opens it too`);
      await page.waitForTimeout(700);
      await press(".lens-back");
      ok(await state("room"), "the back button steps out of it");
      await page.waitForTimeout(900);
      await press('.lens-stops button[data-stop="awards"]');
      ok(await lit("awards"), "the awards have a stop");
      await press(".lens-open");
      ok(await state("case"), "and open into medals and a list, not a web page");
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `.shots/check-${lang}-${size}-awards.png` });
      await page.keyboard.press("Escape");
      ok(await state("room"), "and back out");
      await page.waitForTimeout(900);
      await press('.lens-stops button[data-stop="art-of-waiting"]');
      ok(await lit("art-of-waiting"), "back at a case in the ring");
      if (!touch) {
        const before = await page.locator(".lens-stops [aria-current]").getAttribute("data-stop");
        await page.mouse.move(mid.x, mid.y);
        await page.mouse.down();
        await page.mouse.move(mid.x - 700, mid.y, { steps: 12 });
        await page.mouse.up();
        await page.waitForFunction((b) => { const c = document.querySelector(".lens-stops [aria-current]"); return c && c.dataset.stop !== b; }, before, { timeout: 8000 })
          .then(() => ok(true, "dragging turns the eye"), () => ok(false, "dragging turns the eye"));
        ok(await state("room"), "and a drag does not open anything");
      }
      await page.keyboard.press("Escape");
      ok(await state("door"), "Escape steps back out to the eye");
      await press(".lens-enter");
      ok(await state("room"), "and it is always possible to go back in");
      await press(".lens-back");
      ok(await state("door"), "the back button steps out as well");

      const text = await page.locator(".lens").innerText();
      ok(!/\+?\d[\d\s().-]{8,}\d/.test(text.replace(/\b(19|20)\d\d\b/g, "")), "nothing shaped like a phone number");
      ok(seen.foreign.length === 0, `no third-party requests ${seen.foreign.join(" ")}`);
      const kept = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
      ok(kept === 0 && (await ctx.cookies()).length === 0, "nothing is stored");
      ok(seen.errors.length === 0, `no errors on the page ${seen.errors.join(" | ")}`);
      await press(".lens-plain");
      await page.waitForURL((u) => u.search.includes("plain"), { timeout: 5000 }).catch(() => {});
      ok(await page.locator("main").isVisible(), "the text version is one press away");
      ok(await page.locator(".bar-lens").count() === 1, "and it links back to the scene");
      await ctx.close();
    }
  }
}

// ---- reduced motion: the same page, standing still
console.log("\nreduced motion");
{
  const { ctx, page } = await open("/", "desktop", { calm: true });
  ok((await page.locator("main").isVisible()) && (await page.locator(".lens").isHidden()), "no scene: these visitors get the page");
  ok(await page.evaluate(() => document.querySelector(".hero").offsetHeight <= innerHeight + 1), "the opening does not pin or dive");
  await page.waitForTimeout(2500);
  ok((await page.locator(".eye.blink").count()) === 0, "the eye does not blink");
  ok(await page.locator("video").first().evaluate((v) => v.controls && v.paused), "clips wait for the visitor to press play");
  await ctx.close();
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);

// The check. Builds nothing: run it against `npm run preview` (port 4321).
// Both languages, three sizes, JavaScript on and off, by mouse, keyboard and touch.
// Exits non-zero on any failure. Screenshots go to .shots/; look at them.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:4321";
const sizes = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  phone: { width: 390, height: 844 },
};
const CASES = ["moverse-es-la-meta", "art-of-waiting", "love-language-lessons", "factory-of-emotions"];
const BUDGET = 200 * 1024; // what loads before the visitor scrolls
mkdirSync(".shots", { recursive: true });

let failed = 0;
const ok = (pass, what) => { if (!pass) failed++; console.log(`${pass ? "  ok  " : "  FAIL"} ${what}`); };

const browser = await chromium.launch({ executablePath: process.env.PW_CHROME });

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
      const { ctx, page, seen } = await open(path, size, { js });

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
    const { ctx, page } = await open(path, size);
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
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    ok(await page.evaluate(() => document.activeElement?.classList.contains("skip")), "Tab lands on the skip link");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash === "#work", null, { timeout: 3000 }).then(() => ok(true, "Enter skips to the work"), () => ok(false, "Enter skips to the work"));
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.locator(".bar-lang").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL((u) => u.pathname === (lang === "en" ? "/es/" : "/"), { timeout: 5000 }).then(() => ok(true, "the language switch works from the keyboard"), () => ok(false, "the language switch works from the keyboard"));
    await ctx.close();
  }
}

// ---- reduced motion: the same page, standing still
console.log("\nreduced motion");
{
  const { ctx, page } = await open("/", "desktop", { calm: true });
  ok(await page.evaluate(() => document.querySelector(".hero").offsetHeight <= innerHeight + 1), "the opening does not pin or dive");
  await page.waitForTimeout(2500);
  ok((await page.locator(".eye.blink").count()) === 0, "the eye does not blink");
  ok(await page.locator("video").first().evaluate((v) => v.controls && v.paused), "clips wait for the visitor to press play");
  await ctx.close();
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);

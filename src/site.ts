// Motion on top of the static page: her eye looks around and blinks, the opening
// dives through its pupil, things arrive as you reach them and clips play while
// they are on screen. Nothing here is needed to read the page, and nothing is stored.
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $$ = <T extends Element>(q: string) => Array.from(document.querySelectorAll<T>(q));

// ---- the eyes look at the pointer; without one, they look where the page is going
const eyes = $$<SVGSVGElement>(".eye");
let pointer: { x: number; y: number } | null = null;
let drift = 0; // -1 up, 1 down: the direction of the last scroll
function look() {
  for (const eye of eyes) {
    const r = eye.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    let dx = 0;
    let dy = drift * 0.7;
    if (pointer) {
      const vx = pointer.x - (r.left + r.width / 2);
      const vy = pointer.y - (r.top + r.height / 2);
      const far = Math.hypot(vx, vy) || 1;
      const pull = Math.min(1, far / (r.width * 0.6));
      dx = (vx / far) * pull;
      dy = (vy / far) * pull;
    }
    const still = eye.classList.contains("eye-hero") ? 1 - Math.min(1, progress * 4) : 1;
    eye.style.setProperty("--px", (dx * 24 * still).toFixed(1));
    eye.style.setProperty("--py", (dy * 11 * still).toFixed(1));
  }
}
addEventListener("pointermove", (e) => {
  pointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY };
  look();
});
addEventListener("pointerdown", (e) => {
  pointer = { x: e.clientX, y: e.clientY };
  look();
});
if (!calm) {
  const blink = () => {
    for (const eye of eyes) eye.classList.add("blink");
    setTimeout(() => eyes.forEach((eye) => eye.classList.remove("blink")), 130);
    setTimeout(blink, 2400 + Math.random() * 3600);
  };
  setTimeout(blink, 1800);
}

// ---- scrolling: the dive through the pupil, and the colours of bar and watcher
const hero = document.querySelector<HTMLElement>(".hero")!;
const bar = document.querySelector<HTMLElement>(".bar")!;
const watcher = document.querySelector<HTMLElement>(".watcher")!;
const fields = $$<HTMLElement>("main > section, main > article");
let progress = 0;
let lastY = scrollY;
const under = (y: number) => fields.find((f) => { const r = f.getBoundingClientRect(); return r.top <= y && r.bottom > y; });

function scrolled() {
  drift = Math.sign(scrollY - lastY) || drift;
  lastY = scrollY;
  const span = hero.offsetHeight - innerHeight;
  progress = calm || span <= 0 ? 0 : Math.min(1, Math.max(0, scrollY / span));
  hero.style.setProperty("--p", progress.toFixed(4));
  hero.style.setProperty("--dive", (Math.pow(progress, 3) * 46).toFixed(3));
  root.classList.toggle("past", scrollY > hero.offsetHeight - innerHeight * 0.5);
  root.classList.toggle("down", drift > 0 && scrollY > innerHeight);

  const top = under(28);
  if (top) bar.style.setProperty("--bar", getComputedStyle(top).color);
  const low = under(innerHeight - 40);
  watcher.style.setProperty("--eye", low?.dataset.eye ?? "");
  watcher.style.setProperty("--pupil", low?.dataset.pupil ?? "");
  root.classList.toggle("end", !low || low.id === "contact");
  look();
}
let queued = false;
addEventListener("scroll", () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; scrolled(); });
}, { passive: true });
addEventListener("resize", scrolled);
scrolled();

// ---- things arrive as you reach them
const arrive = new IntersectionObserver((seen) => {
  for (const s of seen) if (s.isIntersecting) { s.target.classList.add("in"); arrive.unobserve(s.target); }
}, { rootMargin: "0px 0px -8% 0px" });
$$(".rise, .shot, .idx li, .award, .job").forEach((el) => arrive.observe(el));

// ---- her creed is read a line at a time
const reading = new IntersectionObserver((seen) => {
  for (const s of seen) s.target.classList.toggle("on", s.isIntersecting);
}, { rootMargin: "-30% 0px -30% 0px" });
$$(".creed-line").forEach((el) => reading.observe(el));

// ---- a clip's still picture is fetched only as the visitor nears it
const near = new IntersectionObserver((seen) => {
  for (const s of seen) if (s.isIntersecting) { const v = s.target as HTMLVideoElement; v.poster = v.dataset.poster ?? ""; near.unobserve(v); }
}, { rootMargin: "100% 0px" });
$$<HTMLVideoElement>("video").forEach((v) => near.observe(v));

// ---- clips play, silent, only while they are on screen
if (!calm) {
  const playing = new IntersectionObserver((seen) => {
    for (const s of seen) {
      const v = s.target as HTMLVideoElement;
      if (s.isIntersecting) void v.play().catch(() => (v.controls = true));
      else v.pause();
    }
  }, { threshold: 0.35 });
  $$<HTMLVideoElement>("video").forEach((v) => { v.controls = false; playing.observe(v); });
}

// ---- the index shows the lead picture of the case under the pointer
const peek = document.querySelector<HTMLElement>(".peek")!;
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  for (const a of $$<HTMLAnchorElement>(".idx a")) {
    const place = (e: PointerEvent) => { peek.style.setProperty("--x", `${e.clientX}px`); peek.style.setProperty("--y", `${e.clientY}px`); };
    a.addEventListener("pointerenter", (e) => { place(e); peek.style.backgroundImage = `url(${a.dataset.peek})`; peek.classList.add("on"); });
    a.addEventListener("pointerleave", () => peek.classList.remove("on"));
    a.addEventListener("pointermove", place);
  }
}

export {};

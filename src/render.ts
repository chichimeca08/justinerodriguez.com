// Renders content.ts to static HTML at build time, so the whole page works with
// JavaScript off. Called from the Vite plugin in vite.config.ts. src/site.ts only
// adds motion on top of this markup.
import type { Award, Content, Job, L, Lang, Picture, Project } from "./content.ts";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Page furniture. Content lives in content.ts; only labels live here.
const ui = {
  skip: { en: "Skip to the work", es: "Saltar al trabajo" },
  work: { en: "Work", es: "Trabajo" },
  awards: { en: "Awards", es: "Premios" },
  about: { en: "About", es: "Sobre mí" },
  experience: { en: "Experience", es: "Experiencia" },
  education: { en: "Education", es: "Educación" },
  contact: { en: "Contact", es: "Contacto" },
  now: { en: "Now", es: "Hoy" },
  brief: { en: "The brief", es: "El brief" },
  story: { en: "The case", es: "El caso" },
  result: { en: "The result", es: "El resultado" },
  role: { en: "Role", es: "Rol" },
  credits: { en: "Credits", es: "Créditos" },
  recognition: { en: "Recognition", es: "Reconocimiento" },
  todo: { en: "TODO", es: "PENDIENTE" },
  scroll: { en: "Scroll", es: "Baja" },
  top: { en: "Back to the top", es: "Volver arriba" },
  enter: { en: "See the world through my lens", es: "Mira el mundo a través de mi lente" },
  back: { en: "Back", es: "Volver" },
  read: { en: "Read as text", es: "Leer como texto" },
  plain: { en: "Text version", es: "Versión de texto" },
  lens: { en: "Through my lens", es: "A través de mi lente" },
  start: { en: "Start", es: "Inicio" },
  left: { en: "Look left", es: "Mirar a la izquierda" },
  right: { en: "Look right", es: "Mirar a la derecha" },
  up: { en: "Look up", es: "Mirar arriba" },
  down: { en: "Look down", es: "Mirar abajo" },
  around: { en: "Look around", es: "Mirar alrededor" },
  hint: { en: "Look around, and up and down. Where you look, there is light.", es: "Mira alrededor, arriba y abajo. Donde miras, hay luz." },
  open: { en: "Open", es: "Abrir" },
  close: { en: "Close", es: "Cerrar" },
  other: { en: "ES", es: "EN" },
  otherLabel: { en: "Ver esta página en español", es: "Read this page in English" },
  medal: {
    gold: { en: "Gold", es: "Oro" },
    silver: { en: "Silver", es: "Plata" },
    bronze: { en: "Bronze", es: "Bronce" },
    shortlist: { en: "Shortlist", es: "Shortlist" },
    winner: { en: "Winner", es: "Ganadora" },
  },
  description: {
    en: "Justine Rodriguez, copywriter. Cannes Young Lions Gold, Clio Health Silver. Work, awards and contact.",
    es: "Justine Rodriguez, copywriter. Oro en Cannes Young Lions, Plata en Clio Health. Trabajo, premios y contacto.",
  },
} as const;

// Each case takes the colours of its own work. `eye` and `pupil` colour her mark
// while that case is on screen.
const tone: Record<string, { bg: string; ink: string; hot?: string; eye: string; pupil?: string }> = {
  "moverse-es-la-meta": { bg: "#c5160f", ink: "#fff4ea", eye: "#0c0c0f", pupil: "#c5160f" },
  "love-language-lessons": { bg: "#74dd00", ink: "#0c1a06", eye: "#0c0c0f", pupil: "#74dd00" },
  "art-of-waiting": { bg: "#15120e", ink: "#ece2cf", hot: "#c9a24b", eye: "#c9a24b" },
  "factory-of-emotions": { bg: "#f1646b", ink: "#1c0f12", eye: "#0c0c0f", pupil: "#f1646b" },
  "coronate-con-spartan": { bg: "#0a49c9", ink: "#ffffff", hot: "#ffd83a", eye: "#ffd83a" },
  "linking-worlds": { bg: "#5a1fe0", ink: "#ffffff", hot: "#ffc917", eye: "#ffc917" },
  "de-carretera": { bg: "#fbeedb", ink: "#5a2d12", hot: "#e0701c", eye: "#5a2d12", pupil: "#fbeedb" },
  "r-3000": { bg: "#10211f", ink: "#e9efe2", hot: "#7fd6c4", eye: "#7fd6c4" },
};

export const path = (lang: Lang) => (lang === "en" ? "/" : "/es/");

export function renderHead(c: Content, lang: Lang): string {
  const other: Lang = lang === "en" ? "es" : "en";
  return `<title>${esc(c.person.name)} · ${esc(c.person.role[lang])}</title>
<meta name="description" content="${esc(ui.description[lang])}">
<link rel="alternate" hreflang="${lang}" href="${path(lang)}">
<link rel="alternate" hreflang="${other}" href="${path(other)}">
<link rel="preload" href="/fonts/archivo-expanded-black.woff2" as="font" type="font/woff2" crossorigin>
<script>(function(d){d.classList.add("js");var plain=/[?&]plain\\b/.test(location.search);if(plain)d.classList.add("plain");else if(!matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("scene");setTimeout(function(){if(!d.classList.contains("lens-on"))d.classList.remove("scene")},8000)}})(document.documentElement)</script>`;
}

// Her own mark, redrawn as a vector so it can look around: a twelve-pointed burst,
// an eye and a pupil. The rays are a little uneven, as in her original.
const BURST = (() => {
  const reach = [1, 0.9, 1.04, 0.94, 1, 0.88, 1.05, 0.95, 1.02, 0.9, 1, 0.96];
  const pts: string[] = [];
  for (let i = 0; i < 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const ray = reach[Math.round((a / (Math.PI * 2)) * 12) % 12];
    const r = 58 + 40 * ray * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 0.85);
    pts.push(`${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
})();
const ALMOND = "M46 100Q100 54 154 100Q100 146 46 100Z";

let eyes = 0;
function eye(cls: string): string {
  const id = `lid${eyes++}`;
  return `<svg class="eye ${cls}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
<clipPath id="${id}"><path d="${ALMOND}"/></clipPath>
<path class="eye-burst" d="${BURST}"/>
<g class="eye-lid"><path class="eye-white" d="${ALMOND}"/><g clip-path="url(#${id})"><circle class="eye-pupil" cx="100" cy="100" r="22"/></g></g>
</svg>`;
}

export function renderBody(c: Content, lang: Lang): string {
  const t = (l: L) => esc(l[lang]);
  const other: Lang = lang === "en" ? "es" : "en";
  const todo = (l: L) => `<p class="todo"><strong>${t(ui.todo)}</strong> ${t(l)}</p>`;
  const count = (m: Award["medal"]) => c.awards.filter((a) => a.medal === m).length;
  const no = (i: number) => String(i + 1).padStart(2, "0");

  const img = (p: Picture, cls = "") =>
    `<img${cls ? ` class="${cls}"` : ""}${p.on ? ` data-on="${p.on}"` : ""} src="${esc(p.src)}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async" alt="${t(p.alt)}">`;
  const shape = (p: Picture) => (p.height > p.width * 1.15 ? "tall" : p.width > p.height * 1.15 ? "wide" : "square");

  // The home line, split so its last two words can carry the colour.
  const words = c.person.line[lang].split(" ");
  const lead = words.slice(0, -2).join(" ");
  const punch = words.slice(-2).join(" ");

  const won = (p: Project) => c.awards.filter((a) => a.project === p.id);
  const medalLine = (a: Award) => `${t(ui.medal[a.medal])} · ${esc(a.show)}${a.year ? ` ${esc(a.year)}` : ""}`;

  const indexRow = (p: Project, i: number) => `<li>
  <a href="#${esc(p.id)}" data-peek="${esc(p.image.src)}">
    <span class="idx-no">${no(i)}</span>
    <span class="idx-title">${esc(p.title)}</span>
    <span class="idx-kind">${t(p.kind)}</span>
    <span class="idx-won">${won(p).map((a) => `<span class="dot ${a.medal}"></span>${t(ui.medal[a.medal])}`).join(" ")}</span>
  </a>
</li>`;

  const project = (p: Project, i: number) => {
    const part = (label: L, text: L, cls = "") => `<div class="part ${cls}"><h4>${t(label)}</h4><p>${t(text)}</p></div>`;
    const k = tone[p.id];
    const look = k
      ? ` style="--bg:${k.bg};--ink:${k.ink}${k.hot ? `;--hot:${k.hot}` : ""}" data-eye="${k.eye}"${k.pupil ? ` data-pupil="${k.pupil}"` : ""}`
      : "";
    return `<article class="case" id="${esc(p.id)}"${look}>
  <header class="case-head">
    <p class="case-no"><span>${no(i)}</span> ${t(p.category)} · ${t(p.kind)}</p>
    <h3 class="rise">${esc(p.title)}</h3>
    ${p.originalTitle ? `<p class="orig">${esc(p.originalTitle)}</p>` : ""}
  </header>
  <div class="case-body">
    <div class="case-text">
      ${p.brief ? part(ui.brief, p.brief) : ""}
      ${p.summary.length ? `<div class="part"><h4>${t(ui.story)}</h4>${p.summary.map((s) => `<p>${t(s)}</p>`).join("")}</div>` : ""}
      ${p.result ? part(ui.result, p.result, "result") : ""}
      <dl class="facts">
        <div><dt>${t(ui.role)}</dt><dd>${t(p.role)}</dd></div>
        ${won(p).length ? `<div><dt>${t(ui.recognition)}</dt><dd>${won(p).map((a) => `<span class="won"><span class="dot ${a.medal}"></span>${medalLine(a)}</span>`).join("")}</dd></div>` : ""}
        <div><dt>${t(ui.credits)}</dt><dd>${p.credits.map((k) => `${esc(k.name)}, ${t(k.role)}`).join("<br>")}</dd></div>
      </dl>
      ${p.video ? `<p><a class="btn" href="${esc(p.video.url)}" rel="noopener">${t(p.video.label)} <span aria-hidden="true">↗</span></a></p>` : ""}
      ${p.todo ? todo(p.todo) : ""}
    </div>
    <div class="case-media${[p.image, ...p.gallery].some((g) => shape(g) === "tall") ? " boards" : ""}">
      ${p.clip ? `<figure class="shot wide lead"><video controls muted loop playsinline preload="none"${p.clip.on ? ` data-on="${p.clip.on}"` : ""} width="960" height="${Math.round(960 / (p.clip.aspect ?? 16 / 9))}" data-poster="${esc(p.clip.poster)}" src="${esc(p.clip.src)}"${p.clip.aspect ? ` data-aspect="${p.clip.aspect.toFixed(3)}"` : ""} aria-label="${t(p.clip.label)}"></video></figure>` : ""}
      <figure class="shot ${shape(p.image)}${p.clip ? "" : " lead"}">${img(p.image)}</figure>
      ${p.gallery.map((g) => `<figure class="shot ${shape(g)}">${img(g)}</figure>`).join("\n      ")}
    </div>
  </div>
</article>`;
  };

  const award = (a: Award) => `<li class="award" id="award-${esc(a.id)}">
  <p class="award-medal"><span class="dot ${a.medal}"></span>${t(ui.medal[a.medal])}</p>
  <h3>${esc(a.show)}${a.year ? ` <span>${esc(a.year)}</span>` : ""}</h3>
  <div class="award-for"><p>${[a.category[lang], a.work && `“${a.work}”`].filter(Boolean).map((s) => esc(s as string)).join(" · ")}</p>${a.todo ? todo(a.todo) : ""}</div>
</li>`;

  const job = (j: Job) => `<li class="job">
  <p class="job-years">${esc(j.years)}</p>
  <h3>${esc(j.employer)}</h3>
  <p class="job-title">${t(j.title)} · ${esc(j.place)}</p>
  <div class="job-notes">${j.notes.map((n) => `<p>${t(n)}</p>`).join("")}</div>
</li>`;

  const tally = (["gold", "silver", "bronze"] as const)
    .map((m) => `<li><strong>${count(m)}</strong><span class="dot ${m}"></span>${t(ui.medal[m])}</li>`)
    .join("");
  const email = c.links.find((l) => l.id === "email");

  return `<a class="skip" href="#work">${t(ui.skip)}</a>
<header class="bar">
  <a class="bar-name" href="#top">${esc(c.person.name)}<span>${t(c.person.role)}</span></a>
  <nav aria-label="${t({ en: "Sections", es: "Secciones" })}">
    <a href="#work">${t(ui.work)}</a>
    <a href="#awards">${t(ui.awards)}</a>
    <a href="#about">${t(ui.about)}</a>
    <a href="#contact">${t(ui.contact)}</a>
    <a class="bar-lens" href="${path(lang)}">${t(ui.lens)}</a>
    <a class="bar-lang" href="${path(other)}" lang="${other}" hreflang="${other}" aria-label="${t(ui.otherLabel)}">${t(ui.other)}</a>
  </nav>
</header>

<main>
<section class="hero" id="top">
  <div class="hero-pin">
    <h1 class="hero-who">${esc(c.person.name)} <span>${t(c.person.role)}</span></h1>
    <p class="hero-line"><span class="hero-lead">${esc(lead)}</span> <span class="hero-punch">${esc(punch)}</span></p>
    <div class="hero-eye">${eye("eye-hero")}<span class="hero-dive"></span></div>
    <p class="hero-hint" aria-hidden="true">${t(ui.scroll)}</p>
  </div>
</section>

<section class="creed" aria-label="${t(ui.about)}">
  ${c.person.creed.map((l) => `<p class="creed-line">${t(l)}</p>`).join("\n  ")}
</section>

<section class="work" id="work">
  <h2 class="label">${t(ui.work)}</h2>
  <ol class="idx">
${c.projects.map(indexRow).join("\n")}
  </ol>
  <div class="peek" aria-hidden="true"></div>
</section>

${c.projects.map(project).join("\n")}

<section class="awards" id="awards">
  <h2 class="label">${t(ui.awards)}</h2>
  <ul class="tally">${tally}</ul>
  <ol class="award-list">
${c.awards.map(award).join("\n")}
  </ol>
</section>

<section class="about" id="about">
  <h2 class="label">${t(ui.about)}</h2>
  <div class="about-grid">
    <figure class="about-face"><img src="${esc(c.person.portrait.src)}" width="${c.person.portrait.width}" height="${c.person.portrait.height}" loading="lazy" decoding="async" alt="${t(c.person.portrait.alt)}"></figure>
    <div class="about-text">
      ${c.person.about.map((p, i) => `<p${i === 0 ? ' class="about-first"' : ""}>${t(p)}</p>`).join("\n      ")}
      <p class="now"><strong>${t(ui.now)}</strong> ${t(c.person.current.title)}, ${esc(c.person.current.employer)}</p>
    </div>
  </div>
  <h2 class="label">${t(ui.experience)}</h2>
  <ol class="jobs">
${c.jobs.map(job).join("\n")}
  </ol>
  <h2 class="label">${t(ui.education)}</h2>
  <ul class="edu">${c.education.map((e) => `<li><strong>${esc(e.school)}</strong> ${t(e.what)}</li>`).join("")}</ul>
</section>

<section class="contact" id="contact" data-eye="#0c0c0f" data-pupil="#d027b6">
  <h2 class="label">${t(ui.contact)}</h2>
  <p class="signoff rise">${t(c.person.signoff)}</p>
  ${email ? `<p class="mail"><a href="${esc(email.url)}">${esc(email.handle)}</a></p>` : ""}
  <ul class="links">${c.links.filter((l) => l.id !== "email").map((l) => `<li><a href="${esc(l.url)}" rel="noopener me">${esc(l.label)} <span>${esc(l.handle)}</span> <span aria-hidden="true">↗</span></a></li>`).join("")}</ul>
  ${eye("eye-contact")}
</section>
</main>

<footer class="foot">
  <p>© ${new Date().getFullYear()} ${esc(c.person.name)}</p>
  <p><a href="${path(other)}" lang="${other}" hreflang="${other}">${t(ui.otherLabel)}</a></p>
</footer>
<a class="watcher" href="#top" aria-label="${t(ui.top)}">${eye("eye-watcher")}</a>

<div class="lens" data-lens="door" hidden>
  <canvas aria-hidden="true"></canvas>
  <div class="lens-black" aria-hidden="true"></div>
  <div class="lens-wake" aria-hidden="true"><b></b><i></i></div>
  <header class="lens-top">
    <p class="lens-name">${esc(c.person.name)}<span>${t(c.person.role)}</span></p>
    <nav aria-label="${t({ en: "Scene", es: "Escena" })}">
      <button type="button" class="lens-back"><span aria-hidden="true">←</span> ${t(ui.back)}</button>
      <a class="lens-plain" href="?plain">${t(ui.plain)}</a>
      <a class="lens-lang" href="${path(other)}" lang="${other}" hreflang="${other}" aria-label="${t(ui.otherLabel)}">${t(ui.other)}</a>
    </nav>
  </header>
  <div class="lens-door">
    <button type="button" class="lens-enter" disabled>${t(ui.enter)} <span aria-hidden="true">→</span></button>
  </div>
  <div class="lens-hud">
    <p class="lens-hint">${t(ui.hint)}</p>
    <p class="lens-caption" aria-live="polite"></p>
    <button type="button" class="lens-open" data-read="${t(ui.read)}" hidden><small>${t(ui.open)}</small> <span></span> <i aria-hidden="true">→</i></button>
    <nav class="lens-turn" aria-label="${t(ui.around)}">
      <button type="button" class="lens-prev" aria-label="${t(ui.left)}">‹</button>
      <span class="lens-count"></span>
      <ol class="lens-stops">
        <li><button type="button" data-stop="top">${t(ui.start)}</button></li>
        ${c.projects.map((p) => `<li><button type="button" data-stop="${esc(p.id)}" title="${esc(p.title)}">${esc(p.title)}</button></li>`).join("\n        ")}
        <li><button type="button" data-stop="awards">${t(ui.awards)}</button></li>
        <li><button type="button" data-stop="about">${t(ui.about)}</button></li>
        <li><button type="button" data-stop="contact">${t(ui.contact)}</button></li>
      </ol>
      <button type="button" class="lens-next" aria-label="${t(ui.right)}">›</button>
    </nav>
    <div class="lens-tilt">
      <button type="button" class="lens-up" aria-label="${t(ui.up)}">›</button>
      <button type="button" class="lens-down" aria-label="${t(ui.down)}">›</button>
    </div>
  </div>
  <div class="lens-panel" role="dialog" aria-modal="true" hidden>
    <button type="button" class="lens-close">${t(ui.close)} <span aria-hidden="true">✕</span></button>
    <div class="lens-sheet"></div>
  </div>
</div>`;
}

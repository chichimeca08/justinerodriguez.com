// Renders content.ts to static HTML at build time, so the page works with
// JavaScript off. Called from the Vite plugin in vite.config.ts.
import type { Award, Content, Job, L, Lang, Project } from "./content.ts";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Page furniture. Content lives in content.ts; only labels live here.
const ui = {
  skip: { en: "Skip to content", es: "Saltar al contenido" },
  work: { en: "Work", es: "Trabajo" },
  awards: { en: "Awards", es: "Premios" },
  about: { en: "About", es: "Sobre mí" },
  experience: { en: "Experience", es: "Experiencia" },
  education: { en: "Education", es: "Educación" },
  contact: { en: "Contact", es: "Contacto" },
  includes: { en: "Includes", es: "Incluye" },
  projects: { en: "projects", es: "proyectos" },
  now: { en: "Now", es: "Hoy" },
  at: { en: "at", es: "en" },
  role: { en: "Role", es: "Rol" },
  credits: { en: "Credits", es: "Créditos" },
  todo: { en: "TODO", es: "PENDIENTE" },
  other: { en: "Español", es: "English" },
  otherLabel: { en: "Ver esta página en español", es: "Read this page in English" },
  site: { en: "Site", es: "Sitio" },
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

export const path = (lang: Lang) => (lang === "en" ? "/" : "/es/");

export function renderHead(c: Content, lang: Lang): string {
  const other: Lang = lang === "en" ? "es" : "en";
  return `<title>${esc(c.person.name)} · ${esc(c.person.role[lang])}</title>
<meta name="description" content="${esc(ui.description[lang])}">
<link rel="alternate" hreflang="${lang}" href="${path(lang)}">
<link rel="alternate" hreflang="${other}" href="${path(other)}">`;
}

export function renderBody(c: Content, lang: Lang): string {
  const t = (l: L) => esc(l[lang]);
  const other: Lang = lang === "en" ? "es" : "en";
  const todo = (l: L) => `<p class="todo"><strong>${t(ui.todo)}</strong> ${t(l)}</p>`;
  const count = (m: Award["medal"]) => c.awards.filter((a) => a.medal === m).length;

  const awardLine = (a: Award) =>
    [a.category[lang], a.work && `“${a.work}”`].filter(Boolean).map((s) => esc(s as string)).join(" · ");

  const project = (p: Project) => {
    const won = c.awards.filter((a) => a.project === p.id);
    return `<li class="card" id="${esc(p.id)}">
  <img src="${esc(p.image.src)}" width="${p.image.width}" height="${p.image.height}" loading="lazy" decoding="async" alt="${t(p.image.alt)}">
  <div class="card-body">
    <p class="eyebrow">${t(p.category)} · ${t(p.kind)}</p>
    <h3>${esc(p.title)}${p.originalTitle && lang === "es" ? ` <span class="orig">${esc(p.originalTitle)}</span>` : ""}</h3>
    ${p.summary.map((s) => `<p>${t(s)}</p>`).join("\n    ")}
    ${won.length ? `<ul class="pills">${won.map((a) => `<li class="pill ${a.medal}">${t(ui.medal[a.medal])} · ${esc(a.show)}${a.year ? ` ${esc(a.year)}` : ""}</li>`).join("")}</ul>` : ""}
    <p class="meta"><strong>${t(ui.credits)}</strong> ${p.credits.map((k) => `${esc(k.name)} (${t(k.role)})`).join(", ")}</p>
    ${p.video ? `<p><a class="btn" href="${esc(p.video.url)}" rel="noopener">${t(p.video.label)}</a></p>` : ""}
    ${p.todo ? todo(p.todo) : ""}
  </div>
</li>`;
  };

  const award = (a: Award) => `<li class="award ${a.medal}" id="award-${esc(a.id)}">
  <span class="medal" aria-hidden="true"></span>
  <p class="award-top"><strong>${t(ui.medal[a.medal])}</strong>${a.year ? ` <span>${esc(a.year)}</span>` : ""}</p>
  <h3>${esc(a.show)}</h3>
  ${awardLine(a) ? `<p>${awardLine(a)}</p>` : ""}
  ${a.todo ? todo(a.todo) : ""}
</li>`;

  const job = (j: Job) => `<li id="job-${esc(j.id)}">
  <p class="years">${esc(j.years)}</p>
  <div><h3>${esc(j.employer)}</h3>
  <p class="meta">${t(j.title)} · ${esc(j.place)}</p>
  ${j.notes.length ? `<ul>${j.notes.map((n) => `<li>${t(n)}</li>`).join("")}</ul>` : ""}</div>
</li>`;

  return `<a class="skip" href="#main">${t(ui.skip)}</a>
<header class="site">
  <a class="name" href="${path(lang)}"><img src="/img/mark.webp" width="32" height="32" alt="">${esc(c.person.name)}</a>
  <nav aria-label="${t(ui.site)}"><a href="#work">${t(ui.work)}</a><a href="#awards">${t(ui.awards)}</a><a href="#about">${t(ui.about)}</a><a href="#contact">${t(ui.contact)}</a><a class="lang" href="${path(other)}" lang="${other}" hreflang="${other}" aria-label="${t(ui.otherLabel)}">${t(ui.other)}</a></nav>
</header>
<main id="main" tabindex="-1">
  <section class="hero" aria-labelledby="hi">
    <p class="role">${t(c.person.role)}</p>
    <h1 id="hi">${esc(c.person.name)}</h1>
    <p class="line">${t(c.person.line)}</p>
    <p class="now">${t(ui.now)}: ${t(c.person.current.title)} ${t(ui.at)} ${esc(c.person.current.employer)}</p>
    <div class="includes" aria-label="${t(ui.includes)}">
      <p class="includes-h">${t(ui.includes)}</p>
      <ul>
        <li><b>${count("gold")}</b> ${t(ui.medal.gold)}</li>
        <li><b>${count("silver")}</b> ${t(ui.medal.silver)}</li>
        <li><b>${count("bronze")}</b> ${t(ui.medal.bronze)}</li>
        <li><b>${c.projects.length}</b> ${t(ui.projects)}</li>
      </ul>
    </div>
  </section>

  <section id="work" aria-labelledby="work-h">
    <h2 id="work-h">${t(ui.work)}</h2>
    <ul class="cards">
${c.projects.map(project).join("\n")}
    </ul>
  </section>

  <section id="awards" aria-labelledby="awards-h">
    <h2 id="awards-h">${t(ui.awards)}</h2>
    <ul class="awards">
${c.awards.map(award).join("\n")}
    </ul>
  </section>

  <section id="about" aria-labelledby="about-h">
    <h2 id="about-h">${t(ui.about)}</h2>
    <div class="about">
      <img src="${esc(c.person.portrait.src)}" width="${c.person.portrait.width}" height="${c.person.portrait.height}" loading="lazy" decoding="async" alt="${t(c.person.portrait.alt)}">
      <div>${c.person.about.map((p) => `<p>${t(p)}</p>`).join("\n      ")}</div>
    </div>
  </section>

  <section id="experience" aria-labelledby="exp-h">
    <h2 id="exp-h">${t(ui.experience)}</h2>
    <ol class="jobs">
${c.jobs.map(job).join("\n")}
    </ol>
    <h2 id="edu-h">${t(ui.education)}</h2>
    <ul class="edu">${c.education.map((e) => `<li><strong>${esc(e.school)}</strong> ${t(e.what)}</li>`).join("")}</ul>
  </section>

  <section id="contact" aria-labelledby="contact-h">
    <h2 id="contact-h">${t(ui.contact)}</h2>
    <ul class="links">${c.links
      .map((l) => `<li><a href="${esc(l.url)}"${l.url.startsWith("mailto:") ? "" : ' rel="noopener me"'}><span>${esc(l.label)}</span><b>${esc(l.handle)}</b></a></li>`)
      .join("")}</ul>
  </section>
</main>
<footer class="site"><img src="/img/mark.webp" width="40" height="40" alt="" loading="lazy"><p>${esc(c.person.name)} · ${t(c.person.role)}</p></footer>`;
}

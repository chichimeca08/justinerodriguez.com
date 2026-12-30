// One short description of each pickable thing, built from the data file.
// The caption shows it; the marker buttons take their names from it.
import type { Content, Lang } from "../content.ts";

export interface Card {
  eyebrow: string;
  title: string;
  lines: string[];
  links: { label: string; url: string }[];
  /** id of the section of the text version that has the rest */
  more: string;
  todo?: string;
}

const words = {
  en: { about: "In the box", awards: "Awards", trophies: "The trophy room", experience: "Experience", desk: "The writing desk", contact: "Contact", mailbox: "The mailbox", now: "Now", at: "at", before: "Before", more: "and {n} more", gold: "Gold", silver: "Silver", bronze: "Bronze", shortlist: "Shortlist", winner: "Winner" },
  es: { about: "En la caja", awards: "Premios", trophies: "El cuarto de trofeos", experience: "Experiencia", desk: "El escritorio", contact: "Contacto", mailbox: "El buzón", now: "Hoy", at: "en", before: "Antes", more: "y {n} más", gold: "Oro", silver: "Plata", bronze: "Bronce", shortlist: "Shortlist", winner: "Ganadora" },
} as const;

/** The order markers are reached by keyboard, and the arrow keys step through. */
export const ORDER = ["about", "love-language-lessons", "factory-of-emotions", "experience", "art-of-waiting", "awards", "contact"];

export function describe(id: string, c: Content, lang: Lang): Card {
  const w = words[lang];
  if (id === "about") {
    return { eyebrow: w.about, title: c.person.name, lines: [c.person.role[lang] + ". " + c.person.about[0][lang]], links: [], more: "about" };
  }
  if (id === "awards") {
    const top = c.awards.slice(0, 3).map((a) => `${w[a.medal]} · ${a.show}${a.year ? " " + a.year : ""}`);
    return { eyebrow: w.trophies, title: w.awards, lines: [...top, w.more.replace("{n}", String(c.awards.length - top.length))], links: [], more: "awards" };
  }
  if (id === "experience") {
    const rest = c.jobs.slice(1, 5).map((j) => j.employer).join(", ");
    return { eyebrow: w.desk, title: w.experience, lines: [`${w.now}: ${c.person.current.title[lang]} ${w.at} ${c.person.current.employer}`, `${w.before}: ${rest}`], links: [], more: "experience" };
  }
  if (id === "contact") {
    return { eyebrow: w.mailbox, title: w.contact, lines: [], links: c.links.map((l) => ({ label: `${l.label}: ${l.handle}`, url: l.url })), more: "contact" };
  }
  const p = c.projects.find((x) => x.id === id)!;
  const won = c.awards.filter((a) => a.project === id).map((a) => `${w[a.medal]} · ${a.show}${a.year ? " " + a.year : ""}`);
  return {
    eyebrow: `${p.category[lang]} · ${p.kind[lang]}`,
    title: p.title,
    lines: [p.summary[0][lang], ...(won.length ? [won.join("  /  ")] : [])],
    links: p.video ? [{ label: p.video.label[lang], url: p.video.url }] : [],
    more: p.id,
    todo: p.todo?.[lang],
  };
}

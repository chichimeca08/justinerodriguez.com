// Decides who gets the 3D scene. Everyone else keeps the plain page, untouched.
// Kept tiny: three.js and the scene load only after this says yes.
// Nothing is remembered between visits: a reload always starts at the scene again.
import type { Lang } from "./content.ts";

const params = new URLSearchParams(location.search);
const lang: Lang = document.documentElement.lang === "es" ? "es" : "en";

function wants3d(): boolean {
  if (params.has("plain")) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

const t = {
  en: {
    alt: "A toy shelf at night. On the left, a fashion-doll box with a doll of Justine Rodriguez inside, labelled Copywriter. On the right, a dream house standing open, with a room for each project, a trophy room, a writing desk in the attic and a mailbox out front.",
    enter: "Open the house", loading: "Loading the house", text: "Text version", backToScene: "Back to the house", lang: "Español", langHref: "/es/",
    hintMouse: "Look around. Click anything that catches your eye.", hintTouch: "Tap a dot to look closer.", hintSwipe: "Swipe to move. Tap a dot to look closer.", things: "Things in the scene", views: "Views", selected: "Selected item",
  },
  es: {
    alt: "Una repisa de juguetes de noche. A la izquierda, una caja de muñeca con una muñeca de Justine Rodriguez adentro, con la etiqueta Copywriter. A la derecha, una casa de ensueño abierta, con un cuarto para cada proyecto, un cuarto de trofeos, un escritorio en el ático y un buzón al frente.",
    enter: "Abrir la casa", loading: "Cargando la casa", text: "Versión de texto", backToScene: "Volver a la casa", lang: "English", langHref: "/",
    hintMouse: "Mira alrededor. Haz clic en lo que te llame la atención.", hintTouch: "Toca un punto para acercarte.", hintSwipe: "Desliza para moverte. Toca un punto para acercarte.", things: "Cosas en la escena", views: "Vistas", selected: "Elemento seleccionado",
  },
}[lang];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

if (wants3d()) {
  const root = document.documentElement;
  const name = document.querySelector("#hi")?.textContent ?? "";
  const role = document.querySelector(".role")?.textContent ?? "";
  const line = document.querySelector(".line")?.textContent ?? "";
  const coarse = matchMedia("(pointer: coarse)").matches;
  const tall = matchMedia("(max-aspect-ratio: 20/23)").matches;
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.innerHTML = `<img class="stage-poster" src="/scene/poster.jpg" alt="" decoding="async">
<canvas class="stage-canvas" role="img" aria-label="${esc(t.alt)}"></canvas>
<div class="intro">
  <p class="intro-role">${esc(role)}</p>
  <p class="intro-name" role="heading" aria-level="1">${esc(name)}</p>
  <p class="intro-line">${esc(line)}</p>
  <div class="intro-go">
    <div class="intro-progress" role="progressbar" aria-label="${esc(t.loading)}"><i></i></div>
    <button type="button" class="intro-enter">${esc(t.enter)}</button>
  </div>
</div>
<div class="hud" hidden>
  <button type="button" class="hud-back"></button>
  <nav class="hud-spots" aria-label="${esc(t.things)}"></nav>
  <section class="caption" aria-live="polite" aria-label="${esc(t.selected)}" hidden></section>
  <nav class="hud-stops" aria-label="${esc(t.views)}" hidden>
    <button type="button" class="stop-prev" aria-label="&lsaquo;">&lsaquo;</button>
    <span class="stop-name" aria-live="polite"></span>
    <button type="button" class="stop-next" aria-label="&rsaquo;">&rsaquo;</button>
  </nav>
  <p class="hud-hint">${esc(coarse ? (tall ? t.hintSwipe : t.hintTouch) : t.hintMouse)}</p>
</div>
<div class="stage-corner">
  <a class="hud-lang" href="${t.langHref}" hreflang="${lang === "en" ? "es" : "en"}">${esc(t.lang)}</a>
  <button type="button" class="hud-text">${esc(t.text)}</button>
</div>`;
  stage.querySelector<HTMLImageElement>(".stage-poster")!.addEventListener("error", (e) => ((e.target as HTMLElement).hidden = true));
  document.body.prepend(stage);
  root.classList.add("immersive");

  // The text version is the plain page underneath. Switching is instant and nothing is stored.
  const returnButton = document.createElement("button");
  returnButton.type = "button";
  returnButton.className = "return-scene";
  returnButton.textContent = t.backToScene;
  returnButton.hidden = true;
  document.body.append(returnButton);
  let live: { pause(paused: boolean): void } | undefined;
  function textVersion(on: boolean, hash?: string) {
    root.classList.toggle("immersive", !on);
    stage.hidden = on;
    returnButton.hidden = !on;
    live?.pause(on);
    const target = on && hash ? document.getElementById(hash) : null;
    if (target) target.scrollIntoView();
    else scrollTo(0, 0);
    if (on) (target ?? document.querySelector<HTMLElement>("#main"))?.focus({ preventScroll: true });
    else stage.querySelector<HTMLElement>(".hud-text")?.focus({ preventScroll: true });
  }
  stage.querySelector(".hud-text")!.addEventListener("click", () => textVersion(true));
  returnButton.addEventListener("click", () => textVersion(false));

  import("./scene/main.ts")
    .then((m) => m.start(stage, lang, (hash) => textVersion(true, hash)))
    .then((s) => {
      live = s;
      stage.classList.add("is-ready");
    })
    .catch((err) => {
      console.error(err);
      textVersion(true); // the plain page has everything
      returnButton.remove();
    });
}

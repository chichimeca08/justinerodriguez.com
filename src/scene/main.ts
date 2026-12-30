// The live scene: loads the baked model, moves the camera, and lets the visitor pick things.
// Levels: 0 the aisle (far away, with the way in), 1 walked up, 2 looking at one thing.
// Escape, the back button and scrolling each step back one level. Nothing is stored.
import { CanvasTexture, Color, Mesh, MeshBasicMaterial, type Object3D, PerspectiveCamera, Raycaster, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { content, type Lang } from "../content.ts";
import anchorData from "./anchors.json";
import { describe, ORDER } from "./items.ts";
import { box } from "./objects/box.ts";
import { dust } from "./objects/dust.ts";
import { house } from "./objects/house.ts";
import { screens } from "./objects/screens.ts";
import type { Anchors, Ctx, SceneModule, Shot } from "./types.ts";

const anchors = anchorData as unknown as Anchors;
const FOV = 30;

const ui = {
  en: { back1: "← Step back", back2: "← Back to the house", more: "Read more", stops: ["The box", "The house"], prev: "Previous view", next: "Next view", todo: "TODO" },
  es: { back1: "← Alejarse", back2: "← Volver a la casa", more: "Leer más", stops: ["La caja", "La casa"], prev: "Vista anterior", next: "Vista siguiente", todo: "PENDIENTE" },
} as const;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function start(stage: HTMLElement, lang: Lang, openText: (hash: string) => void) {
  const $ = <T extends HTMLElement>(sel: string) => stage.querySelector<T>(sel)!;
  const canvas = $<HTMLCanvasElement>(".stage-canvas");
  const words = ui[lang];

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new Scene();
  scene.background = new Color().setRGB(anchors.bg[0], anchors.bg[1], anchors.bg[2]);
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 40);

  const progress = $(".intro-progress i");
  const gltf = await new GLTFLoader().loadAsync("/scene/house.glb", (e) => {
    if (e.total) progress.style.width = `${Math.round((e.loaded / e.total) * 100)}%`;
  });
  const root = gltf.scene;
  // The textures already hold the light: show them as they are.
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const old = o.material as MeshBasicMaterial;
    if (o.name === "glass" || o.parent?.name === "glass") o.material = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false });
    else o.material = new MeshBasicMaterial({ map: old.map ?? null, color: old.color });
  });
  // The wall behind fades into the dark at its edges, so no edge is ever seen.
  const floor = root.getObjectByName("wall");
  if (floor instanceof Mesh) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.55, "#fff");
    grad.addColorStop(1, "#000");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const m = floor.material as MeshBasicMaterial;
    m.alphaMap = new CanvasTexture(c);
    m.transparent = true;
  }
  scene.add(root);

  // ---- state
  let level = 0;
  let picked: string | undefined;
  let stop = 0;
  let paused = false;
  const portrait = () => innerHeight > innerWidth * 1.15;
  const short = () => innerHeight < 520 && innerWidth > innerHeight; // a phone on its side
  const side = new Vector3();
  const coarse = matchMedia("(pointer: coarse)").matches;

  const ctx: Ctx = { scene, camera, root, content, lang, anchors, level: () => level };
  const modules: SceneModule[] = [house(), box(), dust(), screens()];
  for (const m of modules) m.mount(ctx);
  const tell = (type: "hover" | "leave" | "pick", item: string) => modules.forEach((m) => m.input({ type, item }));

  // ---- pickable things: an unseen ball for the pointer to hit, and a real button for everyone else
  const halves: Record<string, Object3D | undefined> = { half_left: root.getObjectByName("half_left"), half_right: root.getObjectByName("half_right") };
  const spots = $(".hud-spots");
  const items = ORDER.filter((id) => anchors.items[id]).map((id) => {
    const a = anchors.items[id];
    const parent = (a.half && halves[a.half]) || scene;
    const ball = new Mesh(new SphereGeometry(Math.min(a.w, a.h) * 0.42, 12, 8), new MeshBasicMaterial({ visible: false }));
    ball.position.fromArray(a.center);
    ball.userData.item = id;
    parent.add(ball);
    const card = describe(id, content, lang);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spot";
    button.innerHTML = `<i aria-hidden="true"></i><span>${esc(card.title)}</span>`;
    button.addEventListener("click", () => show(id));
    button.addEventListener("pointerenter", () => tell("hover", id));
    button.addEventListener("focus", () => tell("hover", id));
    spots.append(button);
    return { id, a, ball, parent, button, card, world: new Vector3(), dir: new Vector3() };
  });

  // ---- camera: every shot is "look at this point from this direction, far enough to fit this much"
  const want = { pos: new Vector3(), look: new Vector3() };
  const look = new Vector3();
  const tmp = new Vector3();
  function frameShot(center: Vector3, dir: Vector3, w: number, h: number, room = 1) {
    const v = Math.tan((FOV * Math.PI) / 360);
    const dist = Math.max(h / 2 / v, w / 2 / (v * camera.aspect)) * room;
    want.look.copy(center);
    want.pos.copy(center).addScaledVector(dir, dist);
  }
  function aim() {
    const shotOf = (s: Shot, room = 1) => frameShot(tmp.fromArray(s.center), new Vector3().fromArray(s.dir), s.w, s.h, room);
    if (level === 0) {
      shotOf(portrait() ? anchors.shots.aisle_tall : anchors.shots.aisle, portrait() ? 1 : 1.12);
      if (short()) {
        // a phone on its side: the name sits on the left, so the toys move right
        side.set(1, 0, 0);
        want.look.addScaledVector(side, -0.45);
        want.pos.addScaledVector(side, -0.45);
      }
      // the name sits over the bottom of the picture: lift the toys clear of it
      const lift = portrait() ? 0.2 : short() ? 0 : 0.2;
      want.look.y -= lift;
      want.pos.y -= lift;
    }
    else if (level === 1) {
      shotOf(portrait() ? anchors.shots[stop === 0 ? "box" : "house"] : anchors.shots.wide);
      if (portrait()) {
        // sit the toy a little above the middle, clear of the buttons at the bottom
        want.look.y -= 0.07;
        want.pos.y -= 0.07;
      }
    }
    else {
      const it = items.find((i) => i.id === picked)!;
      // leave room under the thing for the caption
      if (short()) {
        // a phone on its side: the caption sits on the right, so the thing moves left
        frameShot(it.world, it.dir, it.a.w * 1.9, it.a.h, 1.15);
        side.crossVectors(new Vector3(0, 1, 0), it.dir).normalize();
        want.look.addScaledVector(side, it.a.w * 0.42);
        want.pos.addScaledVector(side, it.a.w * 0.42);
      } else {
        // leave room under the thing for the caption
        frameShot(it.world, it.dir, it.a.w, it.a.h, portrait() ? 1.25 : 1.5);
        want.look.y -= it.a.h * (portrait() ? 0.35 : 0.22);
        want.pos.y -= it.a.h * (portrait() ? 0.35 : 0.22);
      }
    }
  }

  // ---- the caption and the buttons around the picture
  const hud = $(".hud");
  const caption = $(".caption");
  const backButton = $<HTMLButtonElement>(".hud-back");
  const stops = $(".hud-stops");
  const intro = $(".intro");
  function render() {
    stage.dataset.level = String(level);
    intro.hidden = level !== 0;
    hud.hidden = level === 0;
    backButton.textContent = level === 2 ? words.back2 : words.back1;
    stops.hidden = !(level === 1 && portrait());
    $(".stop-name").textContent = words.stops[stop];
    caption.hidden = level !== 2;
    if (level === 2) {
      const c = items.find((i) => i.id === picked)!.card;
      caption.innerHTML = `<p class="caption-eyebrow">${esc(c.eyebrow)}</p><h2>${esc(c.title)}</h2>${c.lines.map((l) => `<p>${esc(l)}</p>`).join("")}${c.todo ? `<p class="caption-todo"><strong>${words.todo}</strong> ${esc(c.todo)}</p>` : ""}<p class="caption-links">${c.links.map((l) => `<a href="${esc(l.url)}"${l.url.startsWith("mailto:") ? "" : ' target="_blank" rel="noopener"'}>${esc(l.label)}</a>`).join("")}<button type="button" class="caption-more" data-more="${esc(c.more)}">${words.more}</button></p>`;
    }
  }
  caption.addEventListener("click", (e) => {
    const more = (e.target as HTMLElement).closest<HTMLElement>("[data-more]");
    if (more) openText(more.dataset.more!);
  });

  function show(id: string) {
    picked = id;
    level = 2;
    tell("pick", id);
    render();
    backButton.focus({ preventScroll: true });
  }
  function enter() {
    level = 1;
    render();
    (items.find((i) => !i.button.hidden)?.button ?? backButton).focus({ preventScroll: true });
  }
  function back() {
    if (level === 2) {
      const was = items.find((i) => i.id === picked);
      level = 1;
      if (portrait()) stop = picked === "about" ? 0 : 1;
      render();
      requestAnimationFrame(() => was?.button.focus({ preventScroll: true }));
    } else if (level === 1) {
      level = 0;
      render();
      $<HTMLButtonElement>(".intro-enter").focus({ preventScroll: true });
    }
  }
  function step(d: number) {
    if (level === 2) {
      const i = items.findIndex((x) => x.id === picked);
      show(items[(i + d + items.length) % items.length].id);
    } else if (level === 1 && portrait()) {
      stop = Math.min(1, Math.max(0, stop + d));
      render();
    }
  }

  $(".intro-enter").addEventListener("click", enter);
  backButton.addEventListener("click", back);
  $(".stop-prev").addEventListener("click", () => step(-1));
  $(".stop-next").addEventListener("click", () => step(1));
  const onKey = (e: KeyboardEvent) => {
    if (paused) return;
    if (e.key === "Escape") back();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  };
  addEventListener("keydown", onKey);
  let wheel = 0;
  let wheelAt = 0;
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    wheel += Math.abs(e.deltaY);
    if (wheel > 90 && performance.now() - wheelAt > 700) {
      wheel = 0;
      wheelAt = performance.now();
      back();
    }
  }, { passive: false });

  // ---- pointer: hover and click with a mouse; on touch, a tap near a marker picks it
  const ray = new Raycaster();
  const pointer = new Vector2();
  const sway = new Vector2();
  let hovered: string | undefined;
  function hit(x: number, y: number): string | undefined {
    pointer.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(items.map((i) => i.ball))[0]?.object.userData.item;
  }
  function near(x: number, y: number): string | undefined {
    let best: string | undefined;
    let bestD = coarse ? 64 : 0;
    for (const i of items) {
      if (i.button.hidden) continue;
      const r = i.button.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bestD) [best, bestD] = [i.id, d];
    }
    return best;
  }
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    sway.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const id = level === 1 ? hit(e.clientX, e.clientY) : undefined;
    if (id !== hovered) {
      if (hovered) tell("leave", hovered);
      if (id) tell("hover", id);
      hovered = id;
      canvas.style.cursor = id ? "pointer" : "";
      for (const i of items) i.button.classList.toggle("is-hot", i.id === id);
    }
  });
  let down: { x: number; y: number } | undefined;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerup", (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const moved = Math.hypot(dx, e.clientY - down.y);
    down = undefined;
    if (level === 1 && portrait() && Math.abs(dx) > 48) return step(dx < 0 ? 1 : -1); // a swipe moves between views
    if (moved > 12 || level !== 1) return; // a stray tap does nothing
    const id = hit(e.clientX, e.clientY) ?? near(e.clientX, e.clientY);
    if (id) show(id);
  });

  // ---- frame loop
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    render();
  }
  addEventListener("resize", resize);
  resize();
  aim();
  camera.position.copy(want.pos);
  look.copy(want.look);

  let last = performance.now();
  let raf = 0;
  const proj = new Vector3();
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    for (const m of modules) m.frame(t, dt);
    scene.updateMatrixWorld();
    for (const i of items) {
      i.world.copy(i.ball.position);
      i.parent.localToWorld(i.world);
      i.dir.fromArray(i.a.dir).transformDirection(i.parent.matrixWorld);
    }
    aim();
    if (level === 1 && !coarse) {
      want.pos.x += sway.x * 0.16;
      want.pos.y -= sway.y * 0.06;
    }
    const k = 1 - Math.exp(-dt * 3.2);
    camera.position.lerp(want.pos, k);
    look.lerp(want.look, k);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    // markers follow their things
    for (const i of items) {
      proj.copy(i.world).project(camera);
      const x = (proj.x * 0.5 + 0.5) * innerWidth;
      const y = (-proj.y * 0.5 + 0.5) * innerHeight;
      const on = level === 1 && proj.z < 1 && x > 16 && x < innerWidth - 16 && y > 16 && y < innerHeight - 16;
      if (i.button.hidden === on) i.button.hidden = !on;
      if (on) i.button.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  render();

  return {
    pause(p: boolean) {
      paused = p;
      cancelAnimationFrame(raf);
      if (!p) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
  };
}

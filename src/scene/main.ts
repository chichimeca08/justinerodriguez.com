// Through her lens. A black room, her eye mark as a 3D model, and one button. The
// camera rushes in through the pupil; after that the visitor is the eye. It can turn
// all the way round, and only what it looks at is lit: her work, her awards, her
// words, set in a ring around it.
//
// Every word and picture in the room is read from the page underneath, which
// vite.config.ts renders from src/content.ts. Nothing is typed a second time here,
// and nothing is stored.
import * as THREE from "three";

const BLACK = 0x0c0c0f;
const CREAM = "#f4f1ed";
const MAGENTA = "#d027b6";
const MEDAL: Record<string, string> = { gold: "#d9a520", silver: "#a9adb5", bronze: "#b5713a" };
const DISPLAY = '"Archivo Expanded", "Arial Black", sans-serif';
const TEXT = '"DM Sans", system-ui, sans-serif';
const R = 12; // how far away the work hangs
const K = 120; // canvas pixels per world unit, for words drawn into textures
const WIDE = 7; // the width a cluster may take
const TAU = Math.PI * 2;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (cur: number, to: number, rate: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-rate * dt));
const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // an angle, as the short way round

interface Stop {
  id: string;
  label: string;
  group: THREE.Group;
  seen: { value: number };
  clip?: { src: string; mat: THREE.ShaderMaterial; el?: HTMLVideoElement };
}

// ---- light: one cone along the gaze. Everything in the room uses it.
const gaze = { value: new THREE.Vector3(0, 0, -1) };
const open = { value: 0 };
const cone = { value: new THREE.Vector2(Math.cos(0.21), Math.cos(0.56)) }; // inner, outer
const VERT = `varying vec2 vUv; varying vec3 vW;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SPOT = `uniform vec3 uGaze; uniform vec2 uCone; uniform float uOpen; varying vec3 vW;
float spot() { return smoothstep(uCone.y, uCone.x, dot(normalize(vW - cameraPosition), uGaze)) * uOpen; }`;
const FRAG = `uniform sampler2D map; uniform float uSeen; varying vec2 vUv;
${SPOT}
void main() {
  vec4 t = texture2D(map, vUv);
  float s = spot();
  gl_FragColor = vec4(t.rgb * (0.012 + uSeen * 0.07 + s * s), t.a);
  #include <colorspace_fragment>
}`;
const shared = () => ({ uGaze: gaze, uCone: cone, uOpen: open });

function lit(map: THREE.Texture, seen: { value: number }, clear = false) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uSeen: seen, ...shared() },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: clear,
    depthWrite: !clear,
  });
}

// ---- words and pictures
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * K);
  c.height = Math.ceil(h * K);
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface Type { size: number; family?: string; weight?: number; color?: string; width?: number; lead?: number; track?: number }
function words(str: string, seen: { value: number }, o: Type) {
  const width = o.width ?? WIDE;
  const px = o.size * K;
  const font = `${o.weight ?? 400} ${px}px ${o.family ?? TEXT}`;
  const set = (g: CanvasRenderingContext2D) => {
    g.font = font;
    if (o.track) g.letterSpacing = `${o.track * px}px`;
  };
  const probe = document.createElement("canvas").getContext("2d")!;
  set(probe);
  const lines: string[] = [];
  let line = "";
  for (const w of str.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (line && probe.measureText(next).width > width * K) { lines.push(line); line = w; } else line = next;
  }
  lines.push(line);
  const lead = o.size * (o.lead ?? 1.18);
  const h = lead * lines.length + o.size * 0.25;
  const tex = paint(width, h, (g) => {
    set(g);
    g.fillStyle = o.color ?? CREAM;
    g.textAlign = "center";
    lines.forEach((l, i) => g.fillText(l, (width * K) / 2, (o.size * 0.95 + i * lead) * K));
  });
  return { obj: new THREE.Mesh(new THREE.PlaneGeometry(width, h), lit(tex, seen, true)) as THREE.Object3D, h };
}

const loader = new THREE.TextureLoader();
/** A picture that fits inside a box, whatever its shape turns out to be. */
function board(src: string, seen: { value: number }, maxW: number, maxH: number, aspect: number) {
  const mat = lit(new THREE.Texture(), seen);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  const fit = (a: number) => { const w = Math.min(maxW, maxH * a); mesh.scale.set(w, w / a, 1); return w / a; };
  const h = fit(aspect);
  loader.load(src, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    mat.uniforms.map.value = t;
  });
  return { obj: mesh as THREE.Object3D, h, mat };
}

/** Pictures side by side, sharing a height, fitted to the cluster's width. */
function row(pics: { src: string; aspect: number }[], seen: { value: number }, maxH: number) {
  const gap = 0.22;
  const sum = pics.reduce((s, p) => s + p.aspect, 0);
  const h = Math.min(maxH, (WIDE - gap * (pics.length - 1)) / sum);
  const g = new THREE.Group();
  let x = -(sum * h + gap * (pics.length - 1)) / 2;
  pics.forEach((p, i) => {
    const b = board(p.src, seen, p.aspect * h, h, p.aspect);
    b.obj.position.set(x + (p.aspect * h) / 2, 0, 0.9 + (i % 2) * 0.35); // a little nearer than the lead picture
    x += p.aspect * h + gap;
    g.add(b.obj);
  });
  return { obj: g as THREE.Object3D, h };
}

/** Stacks parts top to bottom, centred on the eye line. */
function stack(group: THREE.Group, parts: { obj: THREE.Object3D; h: number; gap?: number }[]) {
  const total = parts.reduce((s, p, i) => s + p.h + (i ? p.gap ?? 0.3 : 0), 0);
  let y = total / 2;
  parts.forEach((p, i) => {
    if (i) y -= p.gap ?? 0.3;
    p.obj.position.y = y - p.h / 2;
    y -= p.h;
    group.add(p.obj);
  });
}

/** A colour too dark to read on black is lifted towards white. */
function readable(color: string) {
  const c = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return `#${c.setHSL(hsl.h, hsl.s, Math.max(hsl.l, 0.62)).getHexString()}`;
}

// ---- the room, built from the page
function buildRoom(buttons: HTMLButtonElement[]): { room: THREE.Group; stops: Stop[]; dust: THREE.Points } {
  const room = new THREE.Group();
  const page = (q: string) => clean(document.querySelector(q)?.textContent);
  const label = (s: string, seen: { value: number }, color = MAGENTA) =>
    ({ ...words(s.toUpperCase(), seen, { size: 0.17, weight: 600, track: 0.16, color: readable(color) }), gap: 0 });
  const title = (s: string, seen: { value: number }, size: number, color = CREAM) =>
    ({ ...words(s.toUpperCase(), seen, { size, family: DISPLAY, weight: 900, lead: 1.05, color }), gap: 0.25 });

  const stops: Stop[] = buttons.map((b, i) => {
    const id = b.dataset.stop!;
    const seen = { value: 0 };
    const group = new THREE.Group();
    const a = (i / buttons.length) * TAU;
    group.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R);
    group.rotation.y = -a;
    room.add(group);
    const stop: Stop = { id, label: clean(b.textContent), group, seen };
    const art = document.getElementById(id);

    if (id === "top") {
      stack(group, [
        label(`${page(".hero-who")}`, seen),
        ...Array.from(document.querySelectorAll(".creed-line")).map((l) => ({ ...title(clean(l.textContent), seen, 0.5), gap: 0.55 })),
      ]);
    } else if (art?.matches("article")) {
      const hot = art.style.getPropertyValue("--hot") || art.style.getPropertyValue("--bg") || MAGENTA;
      const pics = Array.from(art.querySelectorAll<HTMLImageElement>(".case-media img")).map((im) => ({
        src: im.getAttribute("src")!,
        aspect: Number(im.getAttribute("width")) / Number(im.getAttribute("height")),
      }));
      const video = art.querySelector("video");
      const lead = video ? { src: video.getAttribute("poster")!, aspect: 16 / 9 } : pics.shift()!;
      const main = board(lead.src, seen, WIDE - 0.6, 3.3, lead.aspect);
      if (video) stop.clip = { src: video.getAttribute("src")!, mat: main.mat };
      const won = Array.from(art.querySelectorAll(".won")).map((w) => clean(w.textContent)).join("  ·  ");
      stack(group, [
        label(page(`#${id} .case-no`), seen, hot),
        title(page(`#${id} h3`), seen, 0.56),
        ...(won ? [{ ...words(won, seen, { size: 0.19, weight: 600 }), gap: 0.1 }] : []),
        { ...main, gap: 0.35 },
        ...(pics.length ? [{ ...row(pics.slice(0, 3), seen, 1.7), gap: 0.3 }] : []),
      ]);
    } else if (id === "awards") {
      const tally = Array.from(document.querySelectorAll(".tally li")).map((li) => ({
        n: clean(li.querySelector("strong")?.textContent),
        what: clean(li.lastChild?.textContent),
        color: MEDAL[li.querySelector(".dot")?.classList[1] ?? ""] ?? CREAM,
      }));
      const rows = Array.from(document.querySelectorAll(".award")).map((li) => ({
        text: `${clean(li.querySelector(".award-medal")?.textContent)} · ${clean(li.querySelector("h3")?.textContent)}`,
        color: MEDAL[li.querySelector(".dot")?.classList[1] ?? ""] ?? CREAM,
      }));
      const th = 1.75;
      const rh = 0.36;
      const h = th + rows.length * rh + 0.1;
      const w = 6;
      const tex = paint(w, h, (g) => {
        g.textAlign = "center";
        tally.forEach((t, i) => {
          const x = (w / tally.length) * (i + 0.5) * K;
          g.fillStyle = t.color;
          g.font = `900 ${1.2 * K}px ${DISPLAY}`;
          g.fillText(t.n, x, 1.1 * K);
          g.fillStyle = CREAM;
          g.font = `600 ${0.17 * K}px ${TEXT}`;
          g.letterSpacing = `${0.03 * K}px`;
          g.fillText(t.what.toUpperCase(), x, 1.42 * K);
          g.letterSpacing = "0px";
        });
        g.textAlign = "left";
        g.font = `500 ${0.21 * K}px ${TEXT}`;
        rows.forEach((r, i) => {
          const y = (th + i * rh + 0.26) * K;
          g.fillStyle = r.color;
          g.beginPath();
          g.arc(0.5 * K, y - 0.07 * K, 0.065 * K, 0, TAU);
          g.fill();
          g.fillStyle = CREAM;
          g.fillText(r.text, 0.75 * K, y, (w - 0.8) * K);
        });
      });
      stack(group, [
        label(stop.label, seen),
        { obj: new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(tex, seen, true)), h, gap: 0.35 },
      ]);
    } else if (id === "about") {
      const face = document.querySelector<HTMLImageElement>(".about-face img");
      stack(group, [
        label(stop.label, seen),
        ...(face ? [{ ...board(face.getAttribute("src")!, seen, 2, 2, Number(face.getAttribute("width")) / Number(face.getAttribute("height"))), gap: 0.35 }] : []),
        { ...words(page(".about-first"), seen, { size: 0.27, lead: 1.42, width: 6.4 }), gap: 0.4 },
        { ...words(page(".now"), seen, { size: 0.2, weight: 600, color: MAGENTA, width: 6.4 }), gap: 0.3 },
      ]);
    } else if (id === "contact") {
      stack(group, [
        label(stop.label, seen, CREAM),
        { ...title(page(".signoff"), seen, 0.95, MAGENTA), gap: 0.45 },
        { ...words(page(".mail"), seen, { size: 0.3, weight: 500 }), gap: 0.45 },
      ]);
    }
    return stop;
  });

  // A floor, so the dark has a shape once the light touches it.
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(22, 96),
    new THREE.ShaderMaterial({
      uniforms: shared(),
      vertexShader: VERT,
      fragmentShader: `${SPOT}
void main() {
  float r = length(vW.xz);
  float ring = 1.0 - smoothstep(0.0, 0.025, abs(fract(r * 0.5) - 0.5));
  gl_FragColor = vec4(vec3(0.05, 0.045, 0.06) * (0.35 + ring) * spot() * smoothstep(21.0, 9.0, r), 1.0);
  #include <colorspace_fragment>
}`,
      // Added to what is behind it, so the floor can only ever give light.
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -5.4;
  room.add(floor);

  // Dust, which only shows inside the beam.
  const n = 420;
  const at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const r = 2.5 + Math.random() * 8.5;
    at.set([Math.sin(a) * r, (Math.random() - 0.5) * 8, Math.cos(a) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(at, 3));
  const dust = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { ...shared(), uPx: { value: 20 } },
    vertexShader: `uniform float uPx; varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; gl_PointSize = uPx / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${SPOT}
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.9) * spot() * 0.14 * smoothstep(0.5, 0.0, d), 1.0);
  #include <colorspace_fragment>
}`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  room.add(dust);
  return { room, stops, dust };
}

// ---- her eye mark as a model: a twelve-pointed burst, a soft white eye, a pupil
function buildEye() {
  const group = new THREE.Group();
  const reach = [1, 0.9, 1.04, 0.94, 1, 0.88, 1.05, 0.95, 1.02, 0.9, 1, 0.96]; // as uneven as her original
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 240; i++) {
    const a = (i / 240) * TAU;
    const ray = reach[Math.round((a / TAU) * 12) % 12];
    const r = (58 + 40 * ray * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 0.85)) / 50;
    pts.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)));
  }
  const burstGeo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 4 });
  burstGeo.translate(0, 0, -0.27);
  const burst = new THREE.Mesh(burstGeo, new THREE.MeshStandardMaterial({ color: MAGENTA, roughness: 0.42 }));
  group.add(burst);

  const lid = new THREE.Group();
  const almond = new THREE.Shape();
  almond.moveTo(-1, 0);
  almond.quadraticCurveTo(0, 0.84, 1, 0);
  almond.quadraticCurveTo(0, -0.84, -1, 0);
  const whiteGeo = new THREE.ExtrudeGeometry(almond, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.17, bevelSize: 0.08, bevelSegments: 10, curveSegments: 48 });
  whiteGeo.translate(0, 0, 0.17);
  // The white writes a stencil so the pupil can slide to the corner of the eye
  // and stay inside it, as it does in her drawing.
  const white = new THREE.Mesh(whiteGeo, new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.3,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  }));
  white.renderOrder = 1;
  const inside = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc };
  const pupil = new THREE.Group();
  const dark = new THREE.Mesh(new THREE.SphereGeometry(0.43, 48, 24), new THREE.MeshStandardMaterial({ color: BLACK, roughness: 0.18, ...inside }));
  dark.scale.z = 0.22;
  dark.renderOrder = 2;
  const glint = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, ...inside }));
  glint.position.set(-0.14, 0.15, 0.1);
  glint.renderOrder = 3;
  pupil.add(dark, glint);
  pupil.position.z = 0.4;
  lid.add(white, pupil);
  group.add(lid);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({
      map: paint(2, 2, (g) => {
        const grad = g.createRadialGradient(K, K, 0, K, K, K);
        grad.addColorStop(0, "rgba(208,39,182,0.34)");
        grad.addColorStop(0.45, "rgba(208,39,182,0.1)");
        grad.addColorStop(1, "rgba(208,39,182,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 2 * K, 2 * K);
      }),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.z = -1;
  group.add(halo);
  return { group, burst, lid, pupil };
}

export function start(): boolean {
  const el = document.querySelector<HTMLElement>(".lens");
  if (!el) return false;
  const $ = <T extends HTMLElement>(q: string) => el.querySelector<T>(q)!;
  const canvas = $<HTMLCanvasElement>("canvas");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: "high-performance" });
  } catch {
    return false;
  }
  renderer.setClearColor(BLACK);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 80);
  camera.rotation.order = "YXZ";
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a1830, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-3, 5, 6);
  scene.add(key);

  const eye = buildEye();
  scene.add(eye.group);

  const black = $(".lens-black");
  const enterBtn = $<HTMLButtonElement>(".lens-enter");
  const openBtn = $<HTMLButtonElement>(".lens-open");
  const panel = $(".lens-panel");
  const sheet = $(".lens-sheet");
  const hud = $(".lens-hud");
  const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>(".lens-stops button"));
  const N = buttons.length;
  const STEP = TAU / N;

  type Mode = "door" | "rush" | "room" | "panel";
  let mode: Mode = "door";
  const setMode = (m: Mode) => { mode = m; el.dataset.lens = m; };
  let room: THREE.Group | null = null;
  let stops: Stop[] = [];
  let dust: THREE.Points | null = null;
  let focus: Stop | null = null;

  // pointer, as -1..1 across the window
  let mx = 0, my = 0, mouse = false, over = false, drag: { x: number; y: number; far: number } | null = null;
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, touched = false, since = 0;
  let D = 8, eyeY = 0.4, rush = 0, perk = 0, blink = 0, nextBlink = 2.2;

  function size() {
    const w = el!.clientWidth, h = el!.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 78 : 55;
    camera.updateProjectionMatrix();
    const t = Math.tan((camera.fov * Math.PI) / 360);
    D = Math.max(4 / (0.56 * 2 * t), 4 / (0.86 * 2 * t * camera.aspect)); // the burst is four units across
    eyeY = 0.07 * 2 * t * D;
    if (mode === "door") eye.group.position.set(0, eyeY, -D);
    if (dust) (dust.material as THREE.ShaderMaterial).uniforms.uPx.value = h * renderer.getPixelRatio() * 0.018;
  }
  addEventListener("resize", size);
  size();

  // ---- the door: the eye watches the pointer, blinks, and waits
  function tickEye(dt: number, time: number) {
    const going = mode === "rush";
    const lookX = going ? 0 : clamp(mx * 1.3, -1, 1);
    const lookY = going ? 0 : clamp((my - 0.14) * 1.3, -1, 1);
    eye.pupil.position.x = ease(eye.pupil.position.x, lookX * 0.5, 7, dt);
    eye.pupil.position.y = ease(eye.pupil.position.y, lookY * 0.2, 7, dt);
    eye.group.rotation.y = ease(eye.group.rotation.y, lookX * 0.26, 4, dt);
    eye.group.rotation.x = ease(eye.group.rotation.x, -lookY * 0.16, 4, dt);
    eye.burst.rotation.z = time * 0.06;
    const s = ease(eye.group.scale.x, 1 + perk * 0.05, 6, dt);
    eye.group.scale.setScalar(s);
    eye.pupil.scale.setScalar(ease(eye.pupil.scale.x, 1 + perk * 0.14, 6, dt));

    nextBlink -= dt;
    if (nextBlink < 0 && !going) { blink = 0.16; nextBlink = 2.4 + Math.random() * 3.6; }
    blink = Math.max(0, blink - dt);
    eye.lid.scale.y = ease(eye.lid.scale.y, blink > 0 ? 0.06 : 1, 30, dt);

    if (going) {
      rush = Math.min(1, rush + dt / 1.5);
      const k = rush * rush * rush;
      camera.position.set(0, eyeY * k, -(D - 0.62) * k);
      black.style.opacity = String(step(0.8, 1, rush));
      if (rush >= 1) arrive();
    } else {
      eye.group.position.y = eyeY + Math.sin(time * 0.9) * 0.05;
    }
  }

  function enter() {
    if (mode !== "door" || !room) return;
    rush = 0;
    setMode("rush");
  }
  function arrive() {
    eye.group.visible = false;
    room!.visible = true;
    camera.position.set(0, 0, 0);
    yaw = toYaw = pitch = toPitch = 0;
    gaze.value.set(0, 0, -1);
    open.value = 0;
    touched = false;
    since = 0;
    setMode("room");
    black.style.opacity = "0";
    $<HTMLButtonElement>(".lens-next").focus({ preventScroll: true });
  }
  function leave() {
    if (mode !== "room") return;
    for (const s of stops) s.clip?.el?.pause();
    setMode("door");
    room!.visible = false;
    eye.group.visible = true;
    eye.group.position.set(0, eyeY, -D);
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    enterBtn.focus({ preventScroll: true });
  }

  // ---- the room: turn, look, light
  const dir = new THREE.Vector3();
  const ray = (x: number, y: number) => dir.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
  const under = (v: THREE.Vector3) => {
    const i = Math.round(Math.atan2(v.x, -v.z) / STEP);
    const off = Math.abs(turn(Math.atan2(v.x, -v.z) - i * STEP));
    return off < 0.33 && Math.abs(Math.asin(clamp(v.y, -1, 1))) < 0.36 ? stops[((i % N) + N) % N] : null;
  };
  const goTo = (i: number) => {
    touched = true;
    mouse = false;
    const cur = Math.round(toYaw / STEP);
    toYaw = (cur + turn((i - cur) * STEP) / STEP) * STEP;
    toYaw = Math.round(toYaw / STEP) * STEP;
    toPitch = 0;
  };
  const nudge = (by: number) => goTo(Math.round(toYaw / STEP) + by);

  function tickRoom(dt: number, time: number) {
    since += dt;
    open.value = ease(open.value, 1, 1.6, dt);
    if (!touched) toYaw = Math.sin(since * 0.55) * 0.24 * Math.min(1, since / 2); // a first look around
    const aim = mouse && over && !drag;
    if (aim && Math.abs(mx) > 0.76 && Math.abs(my) < 0.7) toYaw += Math.sign(mx) * ((Math.abs(mx) - 0.76) / 0.24) * 0.85 * dt;
    yaw = ease(yaw, toYaw, 5, dt);
    pitch = ease(pitch, toPitch, 5, dt);
    camera.rotation.set(pitch, -yaw, 0);
    const lean = aim ? 1 : 0;
    camera.position.set(Math.cos(yaw) * mx * 0.3 * lean, my * 0.2 * lean, Math.sin(yaw) * mx * 0.3 * lean);
    camera.updateMatrixWorld();

    if (aim) ray(mx, my); else camera.getWorldDirection(dir);
    gaze.value.lerp(dir, 1 - Math.exp(-dt * 9)).normalize();

    const now = under(gaze.value);
    for (const s of stops) {
      if (s === now) s.seen.value = ease(s.seen.value, 1, 1.2, dt);
      const lift = s === now && s.id !== "top" ? 1.02 : 1;
      s.group.scale.setScalar(ease(s.group.scale.x, lift, 6, dt));
      if (s.clip) { if (s === now) play(s); else s.clip.el?.pause(); }
    }
    if (now !== focus) {
      focus = now;
      buttons.forEach((b, i) => { if (stops[i] === now) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      const can = !!now && now.id !== "top";
      openBtn.hidden = !can;
      if (can) openBtn.querySelector("span")!.textContent = now!.label;
    }
    canvas.style.cursor = drag ? "grabbing" : aim && now && now.id !== "top" ? "pointer" : "grab";
    dust!.rotation.y = time * 0.012;
  }

  // Clips are fetched the first time the light finds them, and play only while lit.
  function play(s: Stop) {
    const c = s.clip!;
    if (!c.el) {
      const v = document.createElement("video");
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.src = c.src;
      const tex = new THREE.VideoTexture(v);
      tex.colorSpace = THREE.SRGBColorSpace;
      v.addEventListener("playing", () => { c.mat.uniforms.map.value = tex; }, { once: true });
      c.el = v;
    }
    if (c.el.paused) void c.el.play().catch(() => {});
  }

  // ---- a stop, opened: the same case the page shows, laid over the room
  function show(s: Stop | null) {
    const src = s && s.id !== "top" ? document.getElementById(s.id) : null;
    if (mode !== "room" || !src) return;
    for (const x of stops) x.clip?.el?.pause();
    const copy = src.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    copy.querySelectorAll(".award[id]").forEach((n) => n.removeAttribute("id"));
    copy.querySelectorAll(".rise, .shot, .award, .job").forEach((n) => n.classList.add("in"));
    copy.querySelectorAll("video").forEach((v) => (v.controls = true));
    sheet.replaceChildren(copy);
    panel.setAttribute("aria-label", s!.label);
    panel.hidden = false;
    panel.scrollTop = 0;
    hud.inert = true;
    setMode("panel");
    $<HTMLButtonElement>(".lens-close").focus({ preventScroll: true });
  }
  function hide() {
    if (mode !== "panel") return;
    panel.hidden = true;
    sheet.replaceChildren();
    hud.inert = false;
    setMode("room");
    openBtn.focus({ preventScroll: true });
  }

  // ---- input
  const place = (e: PointerEvent) => {
    mx = (e.clientX / el.clientWidth) * 2 - 1;
    my = -((e.clientY / el.clientHeight) * 2 - 1);
  };
  el.addEventListener("pointermove", (e) => {
    over = e.target === canvas;
    if (drag && mode === "room") {
      const k = (camera.fov * Math.PI) / 180 / el.clientHeight;
      toYaw -= (e.clientX - drag.x) * k;
      toPitch = clamp(toPitch + (e.clientY - drag.y) * k, -0.34, 0.34);
      drag.far += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (drag.far > 8) touched = true;
    }
    mouse = e.pointerType === "mouse";
    if (mouse || mode !== "room") place(e);
    if (mouse && mode === "room" && over) touched = true;
  });
  el.addEventListener("pointerleave", () => { over = false; });
  canvas.addEventListener("pointerdown", (e) => {
    place(e);
    if (mode !== "room") return;
    drag = { x: e.clientX, y: e.clientY, far: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  const lift = (e: PointerEvent) => {
    if (!drag) return;
    const tap = drag.far <= 8;
    drag = null;
    if (tap && mode === "room" && e.type === "pointerup") {
      place(e);
      camera.updateMatrixWorld();
      show(under(ray(mx, my)));
    }
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  el.addEventListener("wheel", (e) => {
    if (mode !== "room") return;
    e.preventDefault();
    touched = true;
    toYaw += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.0014;
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (mode === "panel") hide(); else leave(); return; }
    if (mode !== "room") return;
    if (e.key === "ArrowRight") nudge(1);
    else if (e.key === "ArrowLeft") nudge(-1);
    else if (e.key === "ArrowUp") { touched = true; mouse = false; toPitch = clamp(toPitch + 0.17, -0.34, 0.34); }
    else if (e.key === "ArrowDown") { touched = true; mouse = false; toPitch = clamp(toPitch - 0.17, -0.34, 0.34); }
    else return;
    e.preventDefault();
  });
  enterBtn.addEventListener("click", enter);
  enterBtn.addEventListener("pointerenter", () => { perk = 1; });
  enterBtn.addEventListener("pointerleave", () => { perk = 0; });
  enterBtn.addEventListener("focus", () => { perk = 1; });
  enterBtn.addEventListener("blur", () => { perk = 0; });
  $(".lens-back").addEventListener("click", leave);
  $(".lens-prev").addEventListener("click", () => nudge(-1));
  $(".lens-next").addEventListener("click", () => nudge(1));
  $(".lens-close").addEventListener("click", hide);
  openBtn.addEventListener("click", () => show(focus));
  buttons.forEach((b, i) => b.addEventListener("click", () => goTo(i)));

  // ---- go
  let last = performance.now();
  let time = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (mode === "panel") return;
    if (mode === "room") tickRoom(dt, time); else tickEye(dt, time);
    renderer.render(scene, camera);
  });
  el.classList.add("up");

  // The room needs her typefaces before its words can be drawn.
  const faces = ['900 40px "Archivo Expanded"', '400 40px "DM Sans"', '600 40px "DM Sans"'];
  void Promise.all(faces.map((f) => document.fonts.load(f))).catch(() => {}).then(() => {
    const built = buildRoom(buttons);
    built.room.visible = false;
    scene.add(built.room);
    ({ room, stops, dust } = built);
    size();
    enterBtn.disabled = false;
    el.classList.add("ready");
  });
  return true;
}

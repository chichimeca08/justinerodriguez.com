// Through her lens. A black room, her eye mark as a 3D model, and one button. The
// camera rushes in through the pupil; after that the visitor is the eye. It opens,
// sees a flood of light and colour, and then the dark closes in: from there only what
// it looks at is lit. It can turn all the way round and look up and down. Her work,
// her awards and her words hang in a ring around it, with colour drifting between.
//
// Every word and picture in the room is read from the page underneath, which
// vite.config.ts renders from src/content.ts. Nothing is typed a second time here,
// and nothing is stored. The clouds and shapes between the stops are decoration made
// in code; they stand for no project.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const BLACK = 0x0c0c0f;
const CREAM = "#f4f1ed";
const MAGENTA = "#d027b6";
const MEDAL: Record<string, string> = { gold: "#d9a520", silver: "#a9adb5", bronze: "#b5713a" };
const PALETTE = ["#d027b6", "#99ce27", "#f1646b", "#ffd83a", "#2f6bff", "#7fd6c4", "#e0701c", "#f4f1ed"];
const DISPLAY = '"Archivo Expanded", "Arial Black", sans-serif';
const TEXT = '"DM Sans", system-ui, sans-serif';
const R = 18; // how far away the work hangs
const BIG = 1.18; // how much each cluster is enlarged to suit that distance
const K = 120; // canvas pixels per world unit, for words drawn into textures
const WIDE = 7; // the width a cluster may take, before it is enlarged
const TAU = Math.PI * 2;
const UP = 1.3; // how far the eye can look up or down, in radians

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (cur: number, to: number, rate: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-rate * dt));
const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // an angle, as the short way round
// The same "random" room on every visit.
let seed = 20261231;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];

type Seen = { value: number };
type Mover = (t: number) => void;
interface Stop {
  id: string;
  label: string;
  group: THREE.Group;
  seen: Seen;
  clip?: { src: string; mat: THREE.ShaderMaterial; el?: HTMLVideoElement };
}

// ---- light: one cone along the gaze, and the flood of light on first opening
const gaze = { value: new THREE.Vector3(0, 0, -1) };
const open = { value: 0 };
const flash = { value: 0 };
const cone = { value: new THREE.Vector2(Math.cos(0.21), Math.cos(0.56)) }; // inner, outer
const NEVER: Seen = { value: 0 };
const VERT = `varying vec2 vUv; varying vec3 vW; varying vec3 vN;
void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SPOT = `uniform vec3 uGaze; uniform vec2 uCone; uniform float uOpen; uniform float uFlash; varying vec3 vW;
float spot() { float s = smoothstep(uCone.y, uCone.x, dot(normalize(vW - cameraPosition), uGaze)) * uOpen; return s * s; }`;
const shared = () => ({ uGaze: gaze, uCone: cone, uOpen: open, uFlash: flash });
const END = "\n  #include <colorspace_fragment>\n}";

/** A picture or words: dark until looked at, then faintly remembered. */
function lit(map: THREE.Texture, seen: Seen, clear = false) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uSeen: seen, ...shared() },
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D map; uniform float uSeen; varying vec2 vUv;
${SPOT}
void main() {
  vec4 t = texture2D(map, vUv);
  gl_FragColor = vec4(t.rgb * (0.012 + uSeen * 0.07 + spot() + uFlash), t.a);${END}`,
    transparent: clear,
    depthWrite: !clear,
    side: THREE.DoubleSide,
  });
}
/** A plain coloured shape with a little shading. */
function solid(color: string, gain = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(color) }, uGain: { value: gain }, ...shared() },
    vertexShader: VERT,
    fragmentShader: `uniform vec3 uTint; uniform float uGain; varying vec3 vN;
${SPOT}
void main() {
  vec3 n = normalize(vN);
  float shade = 0.5 + 0.5 * dot(n, normalize(vec3(0.35, 0.8, 0.45)));
  float rim = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.0);
  gl_FragColor = vec4(uTint * (0.35 + 0.75 * shade + 0.5 * rim) * (0.012 + spot() + uFlash * 0.9) * uGain, 1.0);${END}`,
    side: THREE.DoubleSide,
  });
}
/** Light only: a soft texture added to whatever is behind it. */
function glow(map: THREE.Texture, color: string, strength: number, seen: Seen = NEVER) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uTint: { value: new THREE.Color(color) }, uGain: { value: strength }, uSeen: seen, ...shared() },
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D map; uniform vec3 uTint; uniform float uGain; uniform float uSeen; varying vec2 vUv;
${SPOT}
void main() {
  float a = texture2D(map, vUv).a;
  gl_FragColor = vec4(uTint * a * uGain * (0.01 + uSeen * 0.06 + spot() + uFlash * 0.8), 1.0);${END}`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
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
function words(str: string, seen: Seen, o: Type) {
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

/** Words set round a circle, repeated until the circle is full. */
function ring(str: string, size: number, color: string) {
  const tex = paint(size, size, (g) => {
    const S = size * K;
    const r = S * 0.43;
    g.font = `900 ${S * 0.052}px ${DISPLAY}`;
    g.fillStyle = color;
    g.textAlign = "center";
    const unit = `${str.toUpperCase()}   ✺   `;
    const w = g.measureText(unit).width;
    const reps = Math.max(1, Math.floor((TAU * r) / w));
    const fit = (TAU * r) / (reps * w);
    g.translate(S / 2, S / 2);
    let a = 0;
    for (let n = 0; n < reps; n++) for (const ch of unit) {
      const cw = g.measureText(ch).width * fit;
      g.save();
      g.rotate(a + cw / 2 / r);
      g.fillText(ch, 0, -r);
      g.restore();
      a += cw / r;
    }
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), lit(tex, NEVER, true));
}

const loader = new THREE.TextureLoader();
/** A picture that fits inside a box, whatever its shape. */
function board(src: string, seen: Seen, maxW: number, maxH: number, aspect: number) {
  const mat = lit(new THREE.Texture(), seen);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  const w = Math.min(maxW, maxH * aspect);
  mesh.scale.set(w, w / aspect, 1);
  loader.load(src, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    mat.uniforms.map.value = t;
  });
  return { obj: mesh as THREE.Object3D, h: w / aspect, mat };
}

/** Pictures side by side, sharing a height, each drifting a little on its own. */
function row(pics: { src: string; aspect: number }[], seen: Seen, maxH: number, movers: Mover[]) {
  const gap = 0.22;
  const sum = pics.reduce((s, p) => s + p.aspect, 0);
  const h = Math.min(maxH, (WIDE - gap * (pics.length - 1)) / sum);
  const g = new THREE.Group();
  let x = -(sum * h + gap * (pics.length - 1)) / 2;
  pics.forEach((p, i) => {
    const b = board(p.src, seen, p.aspect * h, h, p.aspect);
    const z = 0.5 + (i % 2) * 0.3; // nearer than the lead picture
    b.obj.position.set(x + (p.aspect * h) / 2, 0, z);
    x += p.aspect * h + gap;
    g.add(b.obj);
    const phase = rnd() * TAU;
    movers.push((t) => {
      b.obj.position.y = Math.sin(t * 0.7 + phase) * 0.07;
      b.obj.rotation.z = Math.sin(t * 0.5 + phase) * 0.018;
    });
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

/** The outline of her twelve-pointed burst, as uneven as her original. */
function burstPoints(scale = 1, n = 240) {
  const reach = [1, 0.9, 1.04, 0.94, 1, 0.88, 1.05, 0.95, 1.02, 0.9, 1, 0.96];
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const ray = reach[Math.round((a / TAU) * 12) % 12];
    const r = ((58 + 40 * ray * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 0.85)) / 50) * scale;
    pts.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)));
  }
  return pts;
}

// ---- the room, built from the page
function buildRoom(buttons: HTMLButtonElement[]) {
  const room = new THREE.Group();
  const movers: Mover[] = [];
  const N = buttons.length;
  const page = (q: string) => clean(document.querySelector(q)?.textContent);
  const label = (s: string, seen: Seen, color = MAGENTA) =>
    ({ ...words(s.toUpperCase(), seen, { size: 0.17, weight: 600, track: 0.16, color: readable(color) }), gap: 0 });
  const title = (s: string, seen: Seen, size: number, color = CREAM) =>
    ({ ...words(s.toUpperCase(), seen, { size, family: DISPLAY, weight: 900, lead: 1.05, color }), gap: 0.25 });

  // Soft textures shared by every glow and cloud.
  const soft = paint(2, 2, (g) => {
    const grad = g.createRadialGradient(K, K, 0, K, K, K);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.28)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 2 * K, 2 * K);
  });
  const puffs = [0, 1, 2].map(() => paint(4, 2, (g) => {
    for (let i = 0; i < 11; i++) {
      const x = (0.7 + rnd() * 2.6) * K, y = (0.75 + rnd() * 0.6) * K, r = (0.35 + rnd() * 0.45) * K;
      const grad = g.createRadialGradient(x, y - r * 0.15, 0, x, y, r);
      grad.addColorStop(0, "rgba(255,255,255,0.5)");
      grad.addColorStop(0.6, "rgba(255,255,255,0.2)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 4 * K, 2 * K);
    }
  }));
  const around = (obj: THREE.Object3D, a: number, r: number, y: number) => {
    r *= R / 16; // decoration keeps its place relative to the ring of work
    obj.position.set(Math.sin(a) * r, y, -Math.cos(a) * r);
    obj.lookAt(0, y * 0.4, 0);
    room.add(obj);
    return obj;
  };

  const stops: Stop[] = buttons.map((b, i) => {
    const id = b.dataset.stop!;
    const seen: Seen = { value: 0 };
    const group = new THREE.Group();
    const a = (i / N) * TAU;
    group.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R);
    group.rotation.y = -a;
    group.scale.setScalar(BIG);
    room.add(group);
    const stop: Stop = { id, label: clean(b.textContent), group, seen };
    const art = document.getElementById(id);
    let hot = MAGENTA;

    if (id === "top") {
      stack(group, [
        label(`${page(".hero-who")}`, seen),
        ...Array.from(document.querySelectorAll(".creed-line")).map((l) => ({ ...title(clean(l.textContent), seen, 0.5), gap: 0.55 })),
      ]);
    } else if (art?.matches("article")) {
      hot = art.style.getPropertyValue("--hot") || art.style.getPropertyValue("--bg") || MAGENTA;
      const pics = Array.from(art.querySelectorAll<HTMLImageElement>(".case-media img")).map((im) => ({
        src: im.getAttribute("src")!,
        aspect: Number(im.getAttribute("width")) / Number(im.getAttribute("height")),
      }));
      const video = art.querySelector("video");
      const lead = video ? { src: video.dataset.poster!, aspect: Number(video.dataset.aspect) || 16 / 9 } : pics.shift()!;
      const main = board(lead.src, seen, WIDE - 0.6, 3.3, lead.aspect);
      if (video) stop.clip = { src: video.getAttribute("src")!, mat: main.mat };
      const won = Array.from(art.querySelectorAll(".won")).map((w) => clean(w.textContent)).join("  ·  ");
      stack(group, [
        label(page(`#${id} .case-no`), seen, hot),
        title(page(`#${id} h3`), seen, 0.56),
        ...(won ? [{ ...words(won, seen, { size: 0.19, weight: 600 }), gap: 0.1 }] : []),
        { ...main, gap: 0.35 },
        ...(pics.length ? [{ ...row(pics.slice(0, 3), seen, 1.7, movers), gap: 0.3 }] : []),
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
      hot = MEDAL.gold;
      const th = 1.75, rh = 0.36, w = 6;
      const h = th + rows.length * rh + 0.1;
      const tex = paint(w, h, (g) => {
        g.textAlign = "center";
        tally.forEach((t, n) => {
          const x = (w / tally.length) * (n + 0.5) * K;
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
        rows.forEach((r, n) => {
          const y = (th + n * rh + 0.26) * K;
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
      hot = "#99ce27";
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

    // Each stop glows in its own colour, well behind its pictures.
    const aura = new THREE.Mesh(new THREE.PlaneGeometry(17, 13), glow(soft, hot, 0.2, seen));
    aura.position.z = -2.2;
    group.add(aura);

    // The Factory of Emotions keeps making emotions: gumballs rise on either side.
    if (id === "factory-of-emotions") {
      const ball = new THREE.SphereGeometry(1, 20, 14);
      for (let n = 0; n < 18; n++) {
        const m = new THREE.Mesh(ball, solid(pick(["#f1646b", "#8bd450", "#ff9ec4", "#7fd6c4", "#ffd83a", "#b98cff"])));
        const side = n % 2 ? 1 : -1, x = side * (3.9 + rnd() * 0.7), z = rnd() * 2 - 0.5;
        const size = 0.16 + rnd() * 0.24, speed = 0.05 + rnd() * 0.05, phase = rnd();
        group.add(m);
        movers.push((t) => {
          const k = (t * speed + phase) % 1;
          m.position.set(x + Math.sin(t * 0.8 + phase * 9) * 0.25, k * 9 - 4.5, z);
          m.scale.setScalar(size * step(0, 0.12, k) * step(1, 0.85, k));
        });
      }
    }
    return stop;
  });

  // ---- between the stops: clouds and shapes in her colours. Decoration only.
  const star = new THREE.ExtrudeGeometry(new THREE.Shape(burstPoints(0.5, 96)), { depth: 0.18, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
  star.center();
  const shapes = [star, new THREE.SphereGeometry(0.55, 24, 16), new THREE.TorusGeometry(0.55, 0.2, 14, 36), new THREE.CapsuleGeometry(0.3, 0.8, 6, 16), new THREE.IcosahedronGeometry(0.6, 0)];
  const drift = (obj: THREE.Object3D, amount: number) => {
    const y = obj.position.y, phase = rnd() * TAU, spin = (rnd() - 0.5) * 0.5, speed = 0.3 + rnd() * 0.4;
    movers.push((t) => {
      obj.position.y = y + Math.sin(t * speed + phase) * amount;
      obj.rotation.z += spin * 0.016;
      obj.rotation.x = Math.sin(t * speed * 0.7 + phase) * 0.5;
    });
  };
  const cloud = (a: number, r: number, y: number, w: number, color: string, strength = 0.75) => {
    const m = around(new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), glow(pick(puffs), color, strength)), a, r, y);
    const phase = rnd() * TAU, x = m.position.x, z = m.position.z;
    movers.push((t) => { const d = Math.sin(t * 0.05 + phase) * 0.06; m.position.x = x * Math.cos(d) - z * Math.sin(d); m.position.z = x * Math.sin(d) + z * Math.cos(d); });
  };
  for (let i = 0; i < N; i++) {
    const mid = ((i + 0.5) / N) * TAU;
    const tint = PALETTE[i % PALETTE.length];
    // Clouds sit behind the ring of work, low and narrow enough to leave the words clear.
    cloud(mid + (rnd() - 0.5) * 0.1, 21 + rnd() * 3, -1 + rnd() * 3, 6 + rnd() * 3, tint, 0.5);
    cloud(mid + (rnd() - 0.5) * 0.25, 20 + rnd() * 3, 8 + rnd() * 4, 11 + rnd() * 5, PALETTE[(i + 3) % PALETTE.length], 0.6);
    cloud(mid + (rnd() - 0.5) * 0.3, 18 + rnd() * 3, -8 - rnd() * 3, 9 + rnd() * 5, PALETTE[(i + 5) % PALETTE.length], 0.5);
    // Shapes keep to the bands above and below the work, so they never cross the words.
    for (let n = 0; n < 4; n++) {
      const m = new THREE.Mesh(pick(shapes), solid(PALETTE[(i + n * 3) % PALETTE.length]));
      m.scale.setScalar(0.5 + rnd() * 0.9);
      around(m, mid + (rnd() - 0.5) * 0.45, 12 + rnd() * 5, (n % 2 ? 1 : -1) * (6.4 + rnd() * 3.5));
      m.rotation.z = rnd() * TAU;
      drift(m, 0.25 + rnd() * 0.3);
    }
  }
  // Higher up and lower down, so there is something to find when the eye tilts.
  for (let n = 0; n < 26; n++) {
    const high = n % 2 === 0;
    const a = rnd() * TAU, tilt = (high ? 1 : -1) * (0.62 + rnd() * 0.55), r = 14 + rnd() * 5;
    if (n % 3 === 0) cloud(a, Math.cos(tilt) * (r + 6), Math.sin(tilt) * (r + 6), 10 + rnd() * 6, pick(PALETTE), 0.55);
    const m = new THREE.Mesh(pick(shapes), solid(pick(PALETTE)));
    m.scale.setScalar(0.6 + rnd() * 1.3);
    around(m, a, Math.cos(tilt) * r, Math.sin(tilt) * r);
    drift(m, 0.3);
  }

  // Overhead: her burst, turning, with the line from her site set round it.
  const sky = new THREE.Group();
  sky.position.y = 15;
  sky.rotation.x = Math.PI / 2;
  const sun = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(burstPoints(2.6))), solid(MAGENTA, 1.2));
  const sunGlow = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), glow(soft, MAGENTA, 0.5));
  sunGlow.position.z = -0.3;
  const motto = ring(page(".hero-line"), 17, CREAM);
  motto.position.z = 0.2;
  motto.scale.x = -1; // read from below, not from above
  sky.add(sunGlow, sun, motto);
  room.add(sky);
  movers.push((t) => { sun.rotation.z = t * 0.04; motto.rotation.z = -t * 0.025; });

  // Underfoot: rings of colour, and her name set round them.
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(24, 96),
    new THREE.ShaderMaterial({
      uniforms: shared(),
      vertexShader: VERT,
      fragmentShader: `${SPOT}
void main() {
  float r = length(vW.xz);
  float band = floor(r * 0.5);
  vec3 tint = 0.5 + 0.5 * cos(6.2832 * (band * 0.137 + vec3(0.9, 0.25, 0.6)));
  float line = 1.0 - smoothstep(0.0, 0.03, abs(fract(r * 0.5) - 0.5));
  gl_FragColor = vec4((tint * 0.16 + line * 0.25) * (spot() + uFlash * 0.7) * smoothstep(23.0, 8.0, r), 1.0);${END}`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -7;
  const name = ring(page(".hero-who"), 15, CREAM);
  name.rotation.x = -Math.PI / 2;
  name.position.y = -6.95;
  room.add(floor, name);
  movers.push((t) => { name.rotation.z = t * 0.03; });

  // Dust, which only shows in the light.
  const n = 520;
  const at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = 3 + rnd() * 11;
    at.set([Math.sin(a) * r, (rnd() - 0.5) * 16, Math.cos(a) * r], i * 3);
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
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.9) * (spot() + uFlash * 0.6) * 0.16 * smoothstep(0.5, 0.0, d), 1.0);${END}`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  room.add(dust);
  movers.push((t) => { dust.rotation.y = t * 0.012; });
  return { room, stops, dust, movers };
}

// ---- her eye mark as a model: lacquered rays that turn, and a real eye set into
// them, with an eyeball that rolls, an iris, a cornea and a lid that blinks.
function buildEye() {
  const group = new THREE.Group();
  const lacquer = (color: string | number, rough = 0.36) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.45, clearcoatRoughness: 0.3 });

  // Her burst with the almond of her mark cut through it, built as one smooth skin:
  // a ring of points runs from the edge of the eye out to the edge of the rays, the
  // whole swells towards the middle so the lids wrap the eyeball, and both edges
  // are rolled over so nothing looks cut from sheet.
  const reach = [1, 0.9, 1.04, 0.94, 1, 0.88, 1.05, 0.95, 1.02, 0.9, 1, 0.96];
  const outer = (a: number) => ((58 + 40 * reach[Math.round((a / TAU) * 12) % 12] * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 0.85)) / 50) * 0.97;
  const inner = (a: number) => { // the almond y = 0.49 (1 - (x / 1.1)^2), as a distance from the middle
    const k = (0.49 * Math.cos(a) ** 2) / 1.21, sn = Math.abs(Math.sin(a));
    return k < 1e-6 ? 0.49 / sn : (-sn + Math.sqrt(sn * sn + 4 * k * 0.49)) / (2 * k);
  };
  const skin = () => {
    const I = 480, J = 22, T = 0.17;
    const pos: number[] = [], idx: number[] = [];
    for (const side of [1, -1]) for (let i = 0; i < I; i++) {
      const a = (i / I) * TAU, r0 = inner(a), r1 = outer(a);
      for (let j = 0; j <= J; j++) {
        const t = 0.5 - 0.5 * Math.cos((Math.PI * j) / J); // more points near the two edges
        const r = r0 + (r1 - r0) * t;
        const roll = Math.sqrt(1 - Math.pow(Math.abs(2 * t - 1), 3.2));
        pos.push(r * Math.cos(a), r * Math.sin(a), 0.44 * (1 - (r / 1.9) ** 2) + (side > 0 ? T : -T * 0.5) * roll);
      }
    }
    const at = (side: number, i: number, j: number) => side * I * (J + 1) + (i % I) * (J + 1) + j;
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) {
      idx.push(at(0, i, j), at(0, i, j + 1), at(0, i + 1, j), at(0, i + 1, j), at(0, i, j + 1), at(0, i + 1, j + 1));
      idx.push(at(1, i, j), at(1, i + 1, j), at(1, i, j + 1), at(1, i + 1, j), at(1, i + 1, j + 1), at(1, i, j + 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const burst = new THREE.Mesh(skin(), lacquer(MAGENTA));
  // Behind it a darker burst turns slowly, like a shadow of the first.
  const shade = new THREE.Shape(burstPoints(1.1));
  shade.holes.push(new THREE.Path().absarc(0, 0, 1.25, 0, TAU, true));
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(shade, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6 }), new THREE.MeshStandardMaterial({ color: "#571050", roughness: 0.75 }));
  back.position.z = -0.45;
  burst.castShadow = burst.receiveShadow = back.receiveShadow = true;

  // The eyeball sits behind the lids and rolls about its own centre.
  const socket = new THREE.Group();
  socket.position.z = -0.6; // the eyeball is just small enough to hide behind the rays
  const ball = new THREE.Group();
  const white = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 72, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xf4ece8, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  );
  white.receiveShadow = true;
  // The iris is drawn as a strip: across is the way round, down is centre to edge.
  const irisTex = paint(512 / K, 256 / K, (g) => {
    const W = 512, H = 256;
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#050307");
    grad.addColorStop(0.6, "#050307");
    grad.addColorStop(0.65, "#4a0d44");
    grad.addColorStop(0.8, "#a01c8c");
    grad.addColorStop(0.93, "#3a0a35");
    grad.addColorStop(1, "#140612");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 2) { // fibres
      const v = rnd();
      g.fillStyle = v > 0.5 ? `rgba(255,120,230,${(v - 0.5) * 0.45})` : `rgba(20,0,20,${(0.5 - v) * 0.6})`;
      g.fillRect(x, H * (0.63 + rnd() * 0.04), 1 + rnd() * 2, H * (0.24 + rnd() * 0.1));
    }
    const ringGlow = g.createLinearGradient(0, H * 0.61, 0, H * 0.72);
    ringGlow.addColorStop(0, "rgba(255,110,225,0.45)");
    ringGlow.addColorStop(1, "rgba(255,110,225,0)");
    g.fillStyle = ringGlow;
    g.fillRect(0, H * 0.61, W, H * 0.11);
    g.clearRect(0, H - 3, W, 3);
  });
  irisTex.wrapS = THREE.RepeatWrapping;
  const irisGeo = new THREE.SphereGeometry(1.106, 72, 20, 0, TAU, 0, 0.49);
  irisGeo.rotateX(Math.PI / 2);
  const iris = new THREE.Mesh(irisGeo, new THREE.MeshPhysicalMaterial({ map: irisTex, roughness: 0.3, transparent: true }));
  const corneaGeo = new THREE.SphereGeometry(0.66, 48, 20, 0, TAU, 0, 0.93);
  corneaGeo.rotateX(Math.PI / 2);
  const cornea = new THREE.Mesh(corneaGeo, new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.05, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 0.7, depthWrite: false,
  }));
  cornea.position.z = 0.98 - 0.66 * Math.cos(0.93) + 0.02;
  ball.add(white, iris, cornea);

  // The upper lid: a slice of a sphere that swings down over the eyeball.
  const lidGeo = new THREE.SphereGeometry(1.13, 56, 32, Math.PI / 2 + 0.5, 1.15, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  const lidMat = lacquer("#c92bb1");
  lidMat.side = THREE.DoubleSide;
  const lid = new THREE.Mesh(lidGeo, lidMat);
  lid.castShadow = lid.receiveShadow = true;
  socket.add(ball, lid);

  // Two catch-lights that stay put while the eyeball moves, as on a real eye.
  const dot = paint(1, 1, (g) => {
    const grad = g.createRadialGradient(K / 2, K / 2, 0, K / 2, K / 2, K / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.9)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, K, K);
  });
  const glints = new THREE.Group();
  for (const [x, y, s] of [[-0.17, 0.19, 0.2], [0.13, -0.12, 0.08]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false }));
    m.position.set(x, y, 0);
    glints.add(m);
  }
  glints.position.z = 0.72;

  const haloTex = paint(2, 2, (g) => {
    const grad = g.createRadialGradient(K, K, 0, K, K, K);
    grad.addColorStop(0, "rgba(208,39,182,0.42)");
    grad.addColorStop(0.4, "rgba(208,39,182,0.12)");
    grad.addColorStop(1, "rgba(208,39,182,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 2 * K, 2 * K);
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -1.4;

  group.add(halo, back, burst, socket, glints);
  return { group, burst, back, ball, lid, glints };
}

export function start(): boolean {
  const el = document.querySelector<HTMLElement>(".lens");
  if (!el) return false;
  const $ = <T extends HTMLElement>(q: string) => el.querySelector<T>(q)!;
  const canvas = $<HTMLCanvasElement>("canvas");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return false;
  }
  renderer.setClearColor(BLACK);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 90);
  camera.rotation.order = "YXZ";
  // A soft studio to reflect in the lacquer and the eye. Only the eye model uses it.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.24;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0015;
  const rim = new THREE.DirectionalLight(0xff7ae6, 0.7);
  rim.position.set(5, -2, 3);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x2a1030, 0.22));

  const eye = buildEye();
  scene.add(eye.group);
  key.target = eye.group;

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
  let movers: Mover[] = [];
  let focus: Stop | null = null;

  // pointer, as -1..1 across the window
  let mx = 0, my = 0, mouse = false, over = false, drag: { x: number; y: number; far: number } | null = null;
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, touched = false, since = 0;
  let D = 8, eyeY = 0.4, rush = 0, perk = 0, blink = 0, nextBlink = 2.6, shut = 0.1;

  function size() {
    const w = el!.clientWidth, h = el!.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 78 : 55;
    camera.updateProjectionMatrix();
    const t = Math.tan((camera.fov * Math.PI) / 360);
    D = Math.max(4.3 / (0.58 * 2 * t), 4.3 / (0.88 * 2 * t * camera.aspect)); // the burst is a little over four units across
    eyeY = 0.07 * 2 * t * D;
    if (mode === "door") eye.group.position.set(0, eyeY, -D);
    key.position.set(-3.5, 5.5 + eyeY, 7 - D);
    if (dust) (dust.material as THREE.ShaderMaterial).uniforms.uPx.value = h * renderer.getPixelRatio() * 0.018;
  }
  addEventListener("resize", size);
  size();

  // ---- the door: the eye watches the pointer, blinks, and waits
  function tickEye(dt: number, time: number) {
    const going = mode === "rush";
    const lookX = going ? 0 : clamp(mx * 1.3, -1, 1);
    const lookY = going ? 0 : clamp((my - 0.14) * 1.4, -1, 1);
    eye.ball.rotation.y = ease(eye.ball.rotation.y, lookX * 0.36, 8, dt);
    eye.ball.rotation.x = ease(eye.ball.rotation.x, -lookY * 0.17, 8, dt);
    eye.glints.position.x = eye.ball.rotation.y * 0.5;
    eye.glints.position.y = -eye.ball.rotation.x * 0.5;
    eye.group.rotation.y = ease(eye.group.rotation.y, lookX * 0.3, 3.5, dt);
    eye.group.rotation.x = ease(eye.group.rotation.x, -lookY * 0.2, 3.5, dt);
    eye.back.rotation.z = TAU / 24 + time * 0.05;
    eye.group.scale.setScalar(ease(eye.group.scale.x, 1 + perk * 0.05, 6, dt));

    // The lid rests a little low, lifts when the button is reached for, and blinks.
    nextBlink -= dt;
    if (nextBlink < 0 && !going) { blink = 0.15; nextBlink = 2.6 + Math.random() * 3.8; }
    blink = Math.max(0, blink - dt);
    const rest = going ? 0 : perk ? 0.02 : 0.13 - lookY * 0.06;
    shut = ease(shut, blink > 0 ? 0.92 : rest, blink > 0 ? 34 : 16, dt);
    eye.lid.rotation.x = shut;
    eye.glints.scale.setScalar(clamp(1 - (shut - 0.2) * 3, 0, 1));

    if (going) {
      rush = Math.min(1, rush + dt / 1.6);
      const k = rush * rush * rush;
      camera.position.set(0, eyeY * k, -(D - 0.9) * k);
      black.style.opacity = String(step(0.78, 0.97, rush));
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
  // Opening her eye on the room: lids part, light floods in, then the dark settles.
  let wake = 0;
  function arrive() {
    eye.group.visible = false;
    room!.visible = true;
    camera.position.set(0, 0, 0);
    yaw = toYaw = pitch = toPitch = 0;
    gaze.value.set(0, 0, -1);
    open.value = 0;
    flash.value = 1.7;
    touched = false;
    since = 0;
    setMode("room");
    black.style.opacity = "0";
    el!.classList.add("waking");
    clearTimeout(wake);
    wake = window.setTimeout(() => el!.classList.remove("waking"), 3800);
    $<HTMLButtonElement>(".lens-next").focus({ preventScroll: true });
  }
  function leave() {
    if (mode !== "room") return;
    for (const s of stops) s.clip?.el?.pause();
    el!.classList.remove("waking");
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
    const a = Math.atan2(v.x, -v.z);
    const i = Math.round(a / STEP);
    return Math.abs(turn(a - i * STEP)) < STEP * 0.48 && Math.abs(Math.asin(clamp(v.y, -1, 1))) < 0.36 ? stops[((i % N) + N) % N] : null;
  };
  const goTo = (i: number) => {
    touched = true;
    mouse = false;
    const cur = Math.round(toYaw / STEP);
    toYaw = Math.round(cur + turn((i - cur) * STEP) / STEP) * STEP;
    toPitch = 0;
  };
  const nudge = (by: number) => goTo(Math.round(toYaw / STEP) + by);
  const tilt = (by: number) => { touched = true; mouse = false; toPitch = clamp(toPitch + by, -UP, UP); };

  function tickRoom(dt: number, time: number) {
    since += dt;
    // Eyes adjusting: the flood of light fades, and the gaze takes over.
    flash.value = since < 1.3 ? 1.7 : Math.max(0, flash.value - dt * (0.25 + flash.value * 0.9));
    if (since > 1.6) open.value = ease(open.value, 1, 1.4, dt);
    if (!touched) toYaw = Math.sin(since * 0.5) * 0.26 * Math.min(1, since / 3); // a first look around
    const aim = mouse && over && !drag;
    if (aim && Math.abs(mx) > 0.76 && Math.abs(my) < 0.7) toYaw += Math.sign(mx) * ((Math.abs(mx) - 0.76) / 0.24) * 0.85 * dt;
    if (aim && Math.abs(my) > 0.8 && Math.abs(mx) < 0.6) toPitch = clamp(toPitch + Math.sign(my) * ((Math.abs(my) - 0.8) / 0.2) * 0.7 * dt, -UP, UP);
    yaw = ease(yaw, toYaw, 5, dt);
    pitch = ease(pitch, toPitch, 5, dt);
    camera.rotation.set(pitch, -yaw, 0);
    const lean = aim ? 1 : 0;
    camera.position.set(Math.cos(yaw) * mx * 0.3 * lean, my * 0.2 * lean, Math.sin(yaw) * mx * 0.3 * lean);
    camera.updateMatrixWorld();

    if (aim) ray(mx, my); else camera.getWorldDirection(dir);
    gaze.value.lerp(dir, 1 - Math.exp(-dt * 9)).normalize();
    for (const m of movers) m(time);

    const now = under(gaze.value);
    for (const s of stops) {
      if (s === now && open.value > 0.5) s.seen.value = ease(s.seen.value, 1, 1.2, dt);
      const lift = BIG * (s === now && s.id !== "top" ? 1.02 : 1);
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
    copy.querySelectorAll("video").forEach((v) => { v.controls = true; v.poster = v.dataset.poster ?? ""; });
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
      toPitch = clamp(toPitch + (e.clientY - drag.y) * k, -UP, UP);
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
    if (e.shiftKey) toPitch = clamp(toPitch - e.deltaY * 0.0014, -UP, UP);
    else toYaw += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.0014;
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (mode === "panel") hide(); else leave(); return; }
    if (mode !== "room") return;
    if (e.key === "ArrowRight") nudge(1);
    else if (e.key === "ArrowLeft") nudge(-1);
    else if (e.key === "ArrowUp") tilt(0.45);
    else if (e.key === "ArrowDown") tilt(-0.45);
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
  $(".lens-up").addEventListener("click", () => tilt(0.6));
  $(".lens-down").addEventListener("click", () => tilt(-0.6));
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
    ({ room, stops, dust, movers } = built);
    size();
    enterBtn.disabled = false;
    el.classList.add("ready");
  });
  return true;
}

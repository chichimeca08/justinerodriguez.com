// The parts the room and the artifacts share: the light that follows the gaze, the
// materials that answer to it, and words and pictures drawn into textures.
import * as THREE from "three";

export const BLACK = 0x0c0c0f;
export const CREAM = "#f4f1ed";
export const MAGENTA = "#d027b6";
export const MEDAL: Record<string, string> = { gold: "#d9a520", silver: "#a9adb5", bronze: "#b5713a" };
export const PALETTE = ["#d027b6", "#99ce27", "#f1646b", "#ffd83a", "#2f6bff", "#7fd6c4", "#e0701c", "#f4f1ed"];
export const DISPLAY = '"Archivo Expanded", "Arial Black", sans-serif';
export const TEXT = '"DM Sans", system-ui, sans-serif';
export const R = 18; // how far away the work hangs
export const BIG = 1.18; // how much each cluster is enlarged to suit that distance
export const K = 120; // canvas pixels per world unit, for words drawn into textures
export const WIDE = 7; // the width a cluster may take, before it is enlarged
export const TAU = Math.PI * 2;
export const UP = 1.3; // how far the eye can look up or down, in radians

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const ease = (cur: number, to: number, rate: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-rate * dt));
export const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // an angle, as the short way round
// The same "random" room on every visit.
export let seed = 20261231;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];

export type Seen = { value: number };
export type Mover = (t: number) => void;
export interface Stop {
  id: string;
  label: string;
  group: THREE.Group;
  seen: Seen;
  clip?: { src: string; mat: THREE.ShaderMaterial; el?: HTMLVideoElement };
}

// ---- light: one cone along the gaze, and the flood of light on first opening
export const gaze = { value: new THREE.Vector3(0, 0, -1) };
export const open = { value: 0 };
export const flash = { value: 0 };
export const amb = { value: 0 }; // a little light everywhere, used inside a case
export const cone = { value: new THREE.Vector2(Math.cos(0.21), Math.cos(0.56)) }; // inner, outer
export const NEVER: Seen = { value: 0 };
export const VERT = `varying vec2 vUv; varying vec3 vW; varying vec3 vN;
void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const SPOT = `uniform vec3 uGaze; uniform vec2 uCone; uniform float uOpen; uniform float uFlash; uniform float uAmb; varying vec3 vW;
float spot() { float s = smoothstep(uCone.y, uCone.x, dot(normalize(vW - cameraPosition), uGaze)) * uOpen; return s * s; }`;
export const shared = () => ({ uGaze: gaze, uCone: cone, uOpen: open, uFlash: flash, uAmb: amb });
export const END = "\n  #include <colorspace_fragment>\n}";

/** A picture or words: dark until looked at, then faintly remembered. */
export function lit(map: THREE.Texture, seen: Seen, clear = false, own = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uSeen: seen, uOwn: { value: own }, ...shared() },
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D map; uniform float uSeen; uniform float uOwn; varying vec2 vUv;
${SPOT}
void main() {
  vec4 t = texture2D(map, vUv);
  gl_FragColor = vec4(t.rgb * (min(1.06, 0.012 + uAmb + uOwn + uSeen * 0.07 + spot()) + uFlash), t.a);${END}`,
    transparent: clear,
    depthWrite: !clear,
    side: THREE.DoubleSide,
  });
}
/** A plain coloured shape with a little shading. */
export function solid(color: string, gain = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(color) }, uGain: { value: gain }, ...shared() },
    vertexShader: VERT,
    fragmentShader: `uniform vec3 uTint; uniform float uGain; varying vec3 vN;
${SPOT}
void main() {
  vec3 n = normalize(vN);
  float shade = 0.5 + 0.5 * dot(n, normalize(vec3(0.35, 0.8, 0.45)));
  float rim = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.0);
  gl_FragColor = vec4(uTint * (0.35 + 0.75 * shade + 0.5 * rim) * (0.012 + uAmb * 1.4 + spot() + uFlash * 0.9) * uGain, 1.0);${END}`,
    side: THREE.DoubleSide,
  });
}
/** Light only: a soft texture added to whatever is behind it. */
export function glow(map: THREE.Texture, color: string, strength: number, seen: Seen = NEVER) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uTint: { value: new THREE.Color(color) }, uGain: { value: strength }, uSeen: seen, ...shared() },
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D map; uniform vec3 uTint; uniform float uGain; uniform float uSeen; varying vec2 vUv;
${SPOT}
void main() {
  float a = texture2D(map, vUv).a;
  gl_FragColor = vec4(uTint * a * uGain * (0.01 + uAmb * 0.5 + uSeen * 0.06 + spot() + uFlash * 0.8), 1.0);${END}`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// ---- words and pictures
export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * K);
  c.height = Math.ceil(h * K);
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface Type { size: number; family?: string; weight?: number; color?: string; width?: number; lead?: number; track?: number }
export function words(str: string, seen: Seen, o: Type) {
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
export function ring(str: string, size: number, color: string) {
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

export const loader = new THREE.TextureLoader();
const pictures = new Map<string, THREE.Texture>();
/** One texture per picture, however many things show it. */
export function picture(src: string) {
  let t = pictures.get(src);
  if (!t) {
    t = loader.load(src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    pictures.set(src, t);
  }
  return t;
}
/** A picture that fits inside a box, whatever its shape. */
export function board(src: string, seen: Seen, maxW: number, maxH: number, aspect: number) {
  const mat = lit(picture(src), seen);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  const w = Math.min(maxW, maxH * aspect);
  mesh.scale.set(w, w / aspect, 1);
  return { obj: mesh as THREE.Object3D, h: w / aspect, mat };
}

/** Pictures side by side, sharing a height, each drifting a little on its own. */
export function row(pics: { src: string; aspect: number }[], seen: Seen, maxH: number, movers: Mover[]) {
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
export function stack(group: THREE.Group, parts: { obj: THREE.Object3D; h: number; gap?: number }[]) {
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
export function readable(color: string) {
  const c = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return `#${c.setHSL(hsl.h, hsl.s, Math.max(hsl.l, 0.62)).getHexString()}`;
}

/** The outline of her twelve-pointed burst, as uneven as her original. */
export function burstPoints(scale = 1, n = 240) {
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


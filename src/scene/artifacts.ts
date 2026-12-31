// Her work is advertising, so inside a case it is shown the way advertising is met:
// on a billboard, in a street poster case, in a frame on a gallery wall, on a phone,
// a laptop, an old television, a cinema screen, a strip of film, a clipboard. Each
// builder makes one such object in code and puts her picture on it. The words of the
// case are typed onto sheets of paper on a clipboard.
//
// Which object a picture goes on is decided in src/content.ts (`on`), and arrives
// here through the rendered page. Nothing about a case is written in this file.
import * as THREE from "three";
import { CREAM, DISPLAY, K, MAGENTA, TAU, TEXT, clean, glow, lit, paint, picture, rnd, solid, type Mover, type Seen, type Stop } from "./kit.ts";

export type Kind = "billboard" | "mupi" | "frame" | "phone" | "laptop" | "tv" | "poster" | "cinema" | "strip" | "paper";
interface Piece { kind: Kind; src: string; aspect: number; label: string; video?: string; size?: number }
interface Built { group: THREE.Group; mat?: THREE.ShaderMaterial; dist: number; y?: number }

const INK = "#17151a";
const PAPER = "#f3eee4";
let soft: THREE.Texture | null = null;
const softTex = () => soft ??= paint(1, 1, (g) => {
  const grad = g.createRadialGradient(K / 2, K / 2, 0, K / 2, K / 2, K / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.3)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, K, K);
});

// ---- small parts
const at = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const box = (w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) =>
  at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), solid(color)), x, y, z);
const rod = (r: number, len: number, color: string, x = 0, y = 0, z = 0) =>
  at(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), solid(color)), x, y, z);
/** A slab with rounded corners, its front face at z = 0. */
function slab(w: number, h: number, d: number, r: number, color: string) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -d);
  return new THREE.Mesh(g, solid(color));
}
const light = (size: number, color: string, strength: number, x = 0, y = 0, z = 0) =>
  at(new THREE.Mesh(new THREE.PlaneGeometry(size, size), glow(softTex(), color, strength)), x, y, z);
/** Her picture as a flat face. `own` is how much light it gives of itself (a screen or a lightbox). */
function face(src: string, w: number, h: number, seen: Seen, own = 0, z = 0.02) {
  const mat = lit(picture(src), seen, false, own);
  return { mesh: at(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), 0, 0, z), mat };
}
const fit = (aspect: number, maxW: number, maxH: number) => { const w = Math.min(maxW, maxH * aspect); return { w, h: w / aspect }; };

// ---- the objects
function billboard(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 7, 4.1);
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0.3, 0.03);
  g.add(f.mesh, box(w + 0.44, h + 0.44, 0.3, "#24242a", 0, 0, -0.15), box(w + 0.8, 0.07, 0.7, "#3c3c46", 0, -h / 2 - 0.3, 0.3));
  g.add(box(w + 0.8, 0.04, 0.04, "#55555f", 0, -h / 2 + 0.25, 0.64)); // the catwalk rail
  for (const x of w > 5 ? [-w * 0.27, w * 0.27] : [0]) g.add(rod(0.2, 12, "#2c2c33", x, -h / 2 - 6.2, -0.2));
  for (let i = 0; i < 3; i++) { // lamps on arms over the top edge
    const x = (i - 1) * w * 0.32;
    g.add(box(0.05, 0.05, 0.9, "#55555f", x, h / 2 + 0.3, 0.3), box(0.6, 0.09, 0.2, "#6a6a75", x, h / 2 + 0.3, 0.78), light(1.6, "#fff1cf", 0.55, x, h / 2 + 0.05, 0.8));
  }
  return { group: g, mat: f.mat, dist: 11.5, y: 1.3 };
}

/** A street poster case: tall, lit from inside, on a foot. */
function mupi(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 3.6, 4.8);
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0.42, 0.03);
  const body = slab(w + 0.4, h + 0.6, 0.34, 0.14, "#16161b");
  body.position.z = 0;
  g.add(f.mesh, body, box(w * 0.5, 3.4, 0.24, "#16161b", 0, -h / 2 - 1.9, -0.17), box(w * 0.9, 0.14, 0.7, "#222229", 0, -h / 2 - 3.6, -0.17));
  g.add(light(w + 3, CREAM, 0.16, 0, 0, -0.5));
  return { group: g, mat: f.mat, dist: 9, y: 0.5 };
}

/** A gilt frame with a mount, a picture light over it, on a piece of gallery wall. */
function frame(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 4.8 * (p.size ?? 1), 3.2 * (p.size ?? 1));
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0, 0.09);
  const m = 0.3, t = 0.2, gold = "#b8923f";
  const W = w + m * 2, H = h + m * 2;
  g.add(f.mesh, box(W, H, 0.05, "#ebe3d3", 0, 0, 0.04), box(W + 2.6, H + 2.6, 0.12, "#1d1920", 0, 0, -0.12));
  g.add(box(W + t * 2, t, 0.26, gold, 0, H / 2 + t / 2, 0.1), box(W + t * 2, t, 0.26, gold, 0, -H / 2 - t / 2, 0.1), box(t, H, 0.26, gold, -W / 2 - t / 2, 0, 0.1), box(t, H, 0.26, gold, W / 2 + t / 2, 0, 0.1));
  const lamp = rod(0.07, w * 0.45, "#8a6c2c", 0, H / 2 + 0.75, 0.6);
  lamp.rotation.z = Math.PI / 2;
  g.add(lamp, box(0.05, 0.05, 0.6, "#8a6c2c", 0, H / 2 + 0.75, 0.3), light(w * 1.1, "#ffe7b0", 0.3, 0, H / 2 - 0.3, 0.3));
  return { group: g, mat: f.mat, dist: 9, y: 0.2 };
}

function phone(p: Piece, seen: Seen, movers: Mover[]): Built {
  const { w, h } = fit(p.aspect, 5, 3.4);
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0.5, 0.012);
  g.add(f.mesh, slab(w + 0.36, h + 0.36, 0.24, 0.34, "#0b0b0e"));
  const edge = slab(w + 0.44, h + 0.44, 0.16, 0.38, "#5b5b66"); // the metal band round it
  edge.position.z = -0.04;
  const lens = at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), solid("#2a2a33")), -w / 2 - 0.09, 0, 0.01);
  g.add(edge, lens, light(w + 2.5, "#9fc0ff", 0.14, 0, 0, -0.4));
  const phase = rnd() * TAU;
  movers.push((t) => { g.rotation.y = -0.16 + Math.sin(t * 0.5 + phase) * 0.07; g.rotation.x = Math.sin(t * 0.4 + phase) * 0.04; g.position.y = Math.sin(t * 0.7 + phase) * 0.08; });
  const hold = new THREE.Group();
  hold.add(g);
  return { group: hold, mat: f.mat, dist: 7.6 };
}

function laptop(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 4.8, 3);
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0.5, 0.012);
  const lid = slab(w + 0.34, h + 0.34, 0.1, 0.14, "#0d0d10");
  const shell = slab(w + 0.4, h + 0.4, 0.06, 0.16, "#b4b7c0");
  shell.position.z = -0.1;
  const base = new THREE.Group();
  const deck = slab(w + 0.4, 3.1, 0.13, 0.16, "#b4b7c0");
  const keys = at(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, 1.3), solid("#1c1c22")), 0, 0.5, 0.005);
  const pad = at(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), solid("#9da0aa")), 0, -0.85, 0.005);
  base.add(deck, keys, pad);
  base.rotation.x = -Math.PI / 2 + 0.16;
  base.position.set(0, -h / 2 - 0.42, 1.52);
  g.add(f.mesh, lid, shell, base);
  g.rotation.x = -0.08;
  return { group: g, mat: f.mat, dist: 8.2, y: 0.4 };
}

/** An old television set: the Factory of Emotions ends on one. */
function tv(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 4.4, 2.9);
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0.55, 0.1);
  const side = 1.5;
  const body = slab(w + 0.7 + side, h + 1, 2.2, 0.36, "#d7c9b0");
  body.position.x = side / 2;
  const bezel = slab(w + 0.34, h + 0.34, 0.06, 0.28, "#15151a");
  bezel.position.z = 0.07;
  g.add(f.mesh, body, bezel);
  for (const y of [0.75, 0.05]) { const k = rod(0.26, 0.16, "#2a2a30", w / 2 + 0.95, y, 0.08); k.rotation.x = Math.PI / 2; g.add(k); }
  for (let i = 0; i < 5; i++) g.add(box(0.8, 0.05, 0.03, "#9c907a", w / 2 + 0.95, -0.7 - i * 0.13, 0.02)); // the speaker
  for (const s of [-1, 1]) {
    const a = rod(0.03, 2.4, "#8d8d97", s * 0.6 + side / 2, h / 2 + 1.55, -1);
    a.rotation.z = -s * 0.5;
    g.add(a, rod(0.09, 0.9, "#3a2c20", s * (w / 2 + 0.2) + side / 2, -h / 2 - 0.9, -0.4), rod(0.09, 0.9, "#3a2c20", s * (w / 2 + 0.2) + side / 2, -h / 2 - 0.9, -1.8));
  }
  g.add(light(w + 3, "#ffd9f2", 0.14, 0, 0, 0.4));
  g.rotation.y = 0.14;
  return { group: g, mat: f.mat, dist: 8.6, y: 0.2 };
}

/** A poster pasted on a builder's hoarding, a little crooked, taped at the corners. */
function poster(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 4.8, 3.4);
  const g = new THREE.Group();
  const sheet = new THREE.Group();
  const f = face(p.src, w, h, seen, 0, 0.012);
  sheet.add(f.mesh, box(w + 0.18, h + 0.18, 0.01, "#f1ece2", 0, 0, 0.003));
  for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const tape = box(0.5, 0.16, 0.012, "#d9cfa8", (sx * (w + 0.1)) / 2, (sy * (h + 0.1)) / 2, 0.02);
    tape.rotation.z = sx * sy * -0.7;
    sheet.add(tape);
  }
  sheet.rotation.z = (rnd() - 0.5) * 0.07;
  g.add(sheet, box(w + 1.6, h + 1.5, 0.14, "#4a382b", 0, 0, -0.08));
  for (let i = -2; i <= 2; i++) g.add(box(0.03, h + 1.5, 0.02, "#33261d", (i * (w + 1.6)) / 5, 0, -0.005)); // joints between boards
  for (const s of [-1, 1]) g.add(box(0.2, 7, 0.2, "#33261d", s * (w / 2 + 0.5), -h / 2 - 3.9, -0.2));
  return { group: g, mat: f.mat, dist: 9, y: 0.3 };
}

/** A cinema: screen, red curtains, a row of bulbs along the stage. */
function cinema(p: Piece, seen: Seen, movers: Mover[]): Built {
  const { w, h } = fit(p.aspect, 7.4, 4);
  const g = new THREE.Group();
  const f = face(p.src, w, h, seen, 0.5, 0);
  g.add(f.mesh, box(w + 5.4, h + 2.4, 0.1, "#0b090b", 0, 0.1, -0.3));
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(2.6, h + 1.8, 36, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 9) * 0.14);
    geo.computeVertexNormals();
    g.add(at(new THREE.Mesh(geo, solid("#8c1226")), s * (w / 2 + 1.2), 0.1, 0.25));
  }
  g.add(box(w + 5.4, 0.9, 0.5, "#6a0d1c", 0, h / 2 + 0.9, 0.3), box(w + 5.4, 0.6, 2.2, "#171013", 0, -h / 2 - 1, 0.8));
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 15; i++) {
    const b = light(0.5, "#ffd27a", 1, ((i - 7) * (w + 4.6)) / 14, -h / 2 - 0.72, 1.92);
    bulbs.push(b);
    g.add(b);
  }
  movers.push((t) => bulbs.forEach((b, i) => b.scale.setScalar(0.6 + 0.4 * Math.max(0, Math.sin(t * 3 - i * 0.9)))));
  g.add(light(w + 5, "#fff3d6", 0.12, 0, 0, 0.6));
  return { group: g, mat: f.mat, dist: 12, y: 0.6 };
}

/** A strip of film holding up to three of her frames. */
function strip(ps: Piece[], seen: Seen, movers: Mover[]): Built {
  const fw = 2.5, fh = fw / ps[0].aspect, gap = 0.22;
  const W = ps.length * (fw + gap) + gap, H = fh + 0.95;
  const g = new THREE.Group();
  const holes = paint(W, H, (c) => {
    c.fillStyle = "#0a0a0c";
    c.fillRect(0, 0, W * K, H * K);
    c.fillStyle = "#e9e3d6";
    for (let x = 0.14; x < W - 0.2; x += 0.36) for (const y of [0.1, H - 0.34]) c.fillRect(x * K, y * K, 0.2 * K, 0.24 * K);
  });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), lit(holes, seen)));
  ps.forEach((p, i) => { const f = face(p.src, fw, fh, seen, 0.15, 0.01); f.mesh.position.x = -W / 2 + gap + fw / 2 + i * (fw + gap); g.add(f.mesh); });
  g.add(light(W + 2, "#ffe9c2", 0.12, 0, 0, -0.3));
  const phase = rnd() * TAU;
  movers.push((t) => { g.rotation.z = 0.05 + Math.sin(t * 0.45 + phase) * 0.02; g.position.y = Math.sin(t * 0.6 + phase) * 0.1; });
  const hold = new THREE.Group();
  hold.add(g);
  return { group: hold, dist: 8.4 };
}

/** A clipboard holding a sheet. Used for a printed page of hers and for the words of the case. */
function clipboard(w: number, h: number, sheet: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  const board = slab(w + 0.6, h + 1, 0.12, 0.18, "#6d4b2e");
  board.position.set(0, 0.15, -0.03);
  g.add(sheet, box(w, h, 0.02, PAPER, 0, 0, -0.011), board, box(1.5, 0.42, 0.14, "#9a9aa6", 0, h / 2 + 0.2, 0.06), rod(0.16, 0.16, "#7d7d88", 0, h / 2 + 0.44, 0.06));
  g.rotation.x = -0.05;
  return g;
}
function paper(p: Piece, seen: Seen): Built {
  const { w, h } = fit(p.aspect, 5, 3.6);
  const f = face(p.src, w - 0.3, h - 0.3 / p.aspect, seen, 0.06, 0.004);
  return { group: clipboard(w, h, f.mesh), mat: f.mat, dist: 8.4, y: 0.5 };
}

/** Her medals, hung in a row: one for each award on the page, in its own metal. */
function medals(colors: string[], seen: Seen, movers: Mover[]): Built {
  const g = new THREE.Group();
  const gap = 0.74, W = colors.length * gap;
  const bar = rod(0.06, W + 0.6, "#8a6c2c", 0, 1.2, 0);
  bar.rotation.z = Math.PI / 2;
  g.add(bar);
  colors.forEach((color, i) => {
    const m = new THREE.Group();
    const disc = rod(0.3, 0.07, color, 0, -1.25, 0);
    disc.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 36), solid(color, 1.25));
    rim.position.y = -1.25;
    m.add(box(0.24, 1, 0.02, i % 2 ? "#d027b6" : "#f4f1ed", 0, -0.5, 0), disc, rim);
    m.position.set((i - (colors.length - 1) / 2) * gap, 1.2, 0);
    g.add(m);
    const phase = rnd() * TAU;
    movers.push((t) => { m.rotation.z = Math.sin(t * 1.1 + phase) * 0.05; m.rotation.y = Math.sin(t * 0.6 + phase) * 0.35; });
  });
  g.add(light(W + 3, "#ffe7b0", 0.2, 0, 0, -0.6));
  void seen;
  return { group: g, dist: 8.6, y: 0.2 };
}

// ---- the words of the case, typed onto paper
interface Run { text: string; kind: "kicker" | "title" | "label" | "body" | "note" }
function sheets(runs: Run[], hot: string, seen: Seen): Built[] {
  const W = 4.3, MAXH = 6.3, pad = 0.4, Q = 190; // pixels per unit, finer than the room's words: this is read close up
  const styles = {
    kicker: { size: 0.115, font: `600 ${0.115 * Q}px ${TEXT}`, lead: 1.4, after: 0.1, color: hot, track: 0.12, upper: true },
    title: { size: 0.36, font: `900 ${0.36 * Q}px ${DISPLAY}`, lead: 1.04, after: 0.3, color: INK, track: 0, upper: true },
    label: { size: 0.105, font: `700 ${0.105 * Q}px ${TEXT}`, lead: 1.4, after: 0.06, color: hot, track: 0.14, upper: true },
    body: { size: 0.165, font: `400 ${0.165 * Q}px ${TEXT}`, lead: 1.42, after: 0.26, color: INK, track: 0, upper: false },
    note: { size: 0.14, font: `600 ${0.14 * Q}px ${TEXT}`, lead: 1.4, after: 0.2, color: MAGENTA, track: 0, upper: false },
  };
  const probe = document.createElement("canvas").getContext("2d")!;
  type Line = { text: string; y: number; s: (typeof styles)[Run["kind"]] };
  const pages: Line[][] = [[]];
  let y = pad;
  for (const run of runs) {
    const s = styles[run.kind];
    probe.font = s.font;
    probe.letterSpacing = `${s.track * s.size * Q}px`;
    const lines: string[] = [];
    let line = "";
    for (const word of (s.upper ? run.text.toUpperCase() : run.text).split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && probe.measureText(next).width > (W - pad * 2) * Q) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    // A label is never left alone at the foot of a page.
    const need = (run.kind === "label" ? 3 : 1) * s.size * s.lead;
    for (const text of lines) {
      if (y + Math.max(need, s.size * s.lead) > MAXH - pad && pages[pages.length - 1].length) { pages.push([]); y = pad; }
      y += s.size * s.lead;
      pages[pages.length - 1].push({ text, y, s });
    }
    y += s.after;
  }
  return pages.map((lines, n) => {
    const H = n < pages.length - 1 ? MAXH : Math.max(3, lines[lines.length - 1].y + pad + 0.25);
    const c = document.createElement("canvas");
    c.width = W * Q;
    c.height = H * Q;
    const g = c.getContext("2d")!;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, c.width, c.height);
    for (const l of lines) {
      g.font = l.s.font;
      g.letterSpacing = `${l.s.track * l.s.size * Q}px`;
      g.fillStyle = l.s.color;
      g.fillText(l.text, pad * Q, l.y * Q);
    }
    if (pages.length > 1) {
      g.font = `600 ${0.1 * Q}px ${TEXT}`;
      g.fillStyle = "#8b857b";
      g.textAlign = "right";
      g.fillText(`${n + 1} / ${pages.length}`, (W - pad) * Q, (H - 0.2) * Q);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const sheet = at(new THREE.Mesh(new THREE.PlaneGeometry(W, H), lit(tex, seen, false, 0.1)), 0, 0, 0.004);
    return { group: clipboard(W, H, sheet), dist: 9.4, y: 0.75 + (MAXH - H) / 2 };
  });
}

/** Builds the room of one case from its article on the page. */
export function buildCase(id: string): { group: THREE.Group; stations: Stop[]; movers: Mover[] } | null {
  const art = document.getElementById(id);
  if (!art) return null;
  const group = new THREE.Group();
  const movers: Mover[] = [];
  const hot = art.style.getPropertyValue("--hot") || art.style.getPropertyValue("--bg") || MAGENTA;
  const text = (q: string) => clean(art.querySelector(q)?.textContent);
  const all = (q: string, from: Element = art) => Array.from(from.querySelectorAll<HTMLElement>(q));
  const said = (e: Element | null) => clean(e?.textContent);
  const stations: Stop[] = [];
  const add = (b: Built, label: string, seen: Seen, video?: string) => {
    stations.push({ id: `${id}-${stations.length}`, label, group: b.group, seen, clip: video && b.mat ? { src: video, mat: b.mat } : undefined });
    b.group.userData = { dist: b.dist, y: b.y ?? 0 };
  };
  const runs: Run[] = [];
  const pieces: Piece[] = [];
  let heading = text("h3");
  let rack: string[] = [];

  if (id === "awards") { // every award, as the page lists them, and a medal for each
    heading = said(art.querySelector(".label"));
    runs.push({ text: heading, kind: "kicker" }, { text: all(".tally li").map((li) => said(li)).join(" · ").replace(/(\d)(\D)/g, "$1 $2"), kind: "title" });
    for (const a of all(".award")) {
      runs.push({ text: `${said(a.querySelector(".award-medal"))} · ${said(a.querySelector("h3"))}`, kind: "label" });
      const what = all(".award-for p:not(.todo)", a).map(said).join(" ");
      if (what) runs.push({ text: what, kind: "body" });
      const gap = said(a.querySelector(".todo"));
      if (gap) runs.push({ text: gap, kind: "note" });
    }
    const metal: Record<string, string> = { gold: "#d9a520", silver: "#b9bdc6", bronze: "#b5713a" };
    rack = all(".award").map((a) => metal[a.querySelector(".dot")?.classList[1] ?? ""] ?? "#f4f1ed");
  } else if (id === "about") { // her own words, where she has worked, where she studied; her portrait in a frame
    const labels = all(".label");
    heading = said(labels[0]);
    runs.push({ text: heading, kind: "kicker" }, { text: clean(document.querySelector(".lens-name")?.firstChild?.textContent), kind: "title" });
    for (const p of all(".about-text p")) runs.push({ text: said(p), kind: p.classList.contains("now") ? "note" : "body" });
    runs.push({ text: said(labels[1]), kind: "kicker" });
    for (const j of all(".job")) {
      runs.push({ text: `${said(j.querySelector(".job-years"))} · ${said(j.querySelector("h3"))}`, kind: "label" }, { text: [said(j.querySelector(".job-title")), ...all(".job-notes p", j).map(said)].join(" "), kind: "body" });
    }
    runs.push({ text: said(labels[2]), kind: "kicker" });
    for (const e of all(".edu li")) runs.push({ text: said(e), kind: "body" });
    const face = art.querySelector<HTMLImageElement>(".about-face img");
    if (face) pieces.push({ kind: "frame", src: face.getAttribute("src")!, aspect: Number(face.getAttribute("width")) / Number(face.getAttribute("height")), label: face.alt, size: 0.7 });
  } else if (id === "contact") {
    heading = said(art.querySelector(".label"));
    runs.push({ text: heading, kind: "kicker" }, { text: text(".signoff"), kind: "title" }, { text: text(".mail"), kind: "body" });
    for (const l of all(".links li")) runs.push({ text: said(l).replace("↗", "").trim(), kind: "body" });
  } else {
  // The words, in the order the page gives them.
  runs.push({ text: text(".case-no"), kind: "kicker" }, { text: text("h3"), kind: "title" });
  const orig = text(".orig");
  if (orig) runs.push({ text: orig, kind: "body" });
  for (const part of Array.from(art.querySelectorAll(".case-text .part"))) {
    runs.push({ text: clean(part.querySelector("h4")?.textContent), kind: "label" });
    for (const p of Array.from(part.querySelectorAll("p"))) runs.push({ text: clean(p.textContent), kind: "body" });
  }
  for (const row of Array.from(art.querySelectorAll(".facts > div"))) {
    runs.push({ text: clean(row.querySelector("dt")?.textContent), kind: "label" });
    const dd = row.querySelector("dd")!;
    const lines = dd.querySelector(".won") ? Array.from(dd.querySelectorAll(".won")).map((w) => clean(w.textContent)) : dd.innerHTML.split(/<br\s*\/?>/).map((h) => clean(h.replace(/<[^>]+>/g, "")));
    runs.push({ text: lines.join(" · "), kind: "body" });
  }
  const todo = text(".todo");
  if (todo) runs.push({ text: todo, kind: "note" });

  // Her pictures and clip, each with the object it belongs on.
  for (const m of all(".case-media video, .case-media img")) {
    const film = m instanceof HTMLVideoElement;
    pieces.push({
      kind: (m.dataset.on ?? "poster") as Kind,
      src: film ? m.dataset.poster! : m.getAttribute("src")!,
      aspect: Number(m.getAttribute("width")) / Number(m.getAttribute("height")),
      label: film ? m.getAttribute("aria-label") ?? "" : m.getAttribute("alt") ?? "",
      video: film ? m.getAttribute("src")! : undefined,
    });
  }
  }

  const words: Seen = { value: 0 };
  sheets(runs, darker(hot), words).forEach((b, i, pages) => add(b, pages.length > 1 ? `${heading} (${i + 1}/${pages.length})` : heading, words));
  if (rack.length) { const seen: Seen = { value: 0 }; add(medals(rack, seen, movers), all(".tally li").map((li) => said(li).replace(/(\d)(\D)/g, "$1 $2")).join(" · "), seen); }
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    const seen: Seen = { value: 0 };
    if (p.kind === "strip") {
      const run = [p];
      while (run.length < 3 && pieces[i + 1]?.kind === "strip") run.push(pieces[++i]);
      add(strip(run, seen, movers), run.map((r) => r.label).join(" "), seen);
    } else {
      const b = p.kind === "billboard" ? billboard(p, seen) : p.kind === "mupi" ? mupi(p, seen) : p.kind === "frame" ? frame(p, seen)
        : p.kind === "phone" ? phone(p, seen, movers) : p.kind === "laptop" ? laptop(p, seen) : p.kind === "tv" ? tv(p, seen)
        : p.kind === "cinema" ? cinema(p, seen, movers) : p.kind === "paper" ? paper(p, seen) : poster(p, seen);
      add(b, p.label, seen, p.video);
    }
  }

  // Set them round the visitor, the words straight ahead, the work following to the right.
  const n = stations.length;
  const spread = Math.min(TAU / n, 0.8);
  stations.forEach((s, i) => {
    const a = i * spread, { dist, y } = s.group.userData as { dist: number; y: number };
    const hold = new THREE.Group();
    hold.position.set(Math.sin(a) * dist, y, -Math.cos(a) * dist);
    hold.rotation.y = -a;
    hold.add(s.group, light(11, hot, 0.1, 0, 0, -1.6));
    s.group = hold;
    group.add(hold);
  });
  group.userData.spread = spread;
  return { group, stations, movers };
}

/** Ink for paper: a case colour dark enough to read on cream. */
function darker(color: string) {
  const c = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return `#${c.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.min(hsl.l, 0.38)).getHexString()}`;
}

/* Ideastone 3D object. One WebGL canvas, fixed over the page, pointer-events off.
   A few thousand blocks form the logo diamond in the hero, then reassemble into each
   service as its panel passes: stacked sheets, three linked nodes, a receipt printer,
   a printed enclosure. Panel scroll progress builds each shape step by step.
   The page scrolls natively; only the object moves. Falls back to the CSS diamond without WebGL. */
import * as THREE from "./vendor/three.module.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COUNT = innerWidth < 900 ? 1200 : 2400;
const C = { orange: 0xfb8700, orange2: 0xffa73d, navy: 0x00133b, blue: 0x0064f6, blue2: 0x3d8bff, mist: 0x8f9dbb, paper: 0xdde3ee };

/* ---------- formations: lists of { p:[x,y,z], s:[sx,sy,sz], c:hex, ph:0..1 } in a unit cube ---------- */
const F = {};

F.diamond = () => {
  const out = [], L = 34;
  for (let li = 0; li < L; li++) {
    const y = -0.5 + (li + 0.5) / L, w = 0.5 - Math.abs(y);
    const n = Math.max(1, Math.round((w * 4) / 0.03));
    for (let k = 0; k < n; k++) {
      const u = (k / n) * 4, side = Math.floor(u), f = u - side;
      const cx = [w, 0, -w, 0, w], cz = [0, w, 0, -w, 0];
      out.push({ p: [cx[side] + (cx[side + 1] - cx[side]) * f, y, cz[side] + (cz[side + 1] - cz[side]) * f],
        s: [0.036, 0.024, 0.036], c: li % 2 ? C.orange : C.orange2, ph: 0 });
    }
  }
  return out;
};

/* Building helpers: flat panels of blocks, lines, block spheres */
const B = (out, p, s, c, ph) => out.push({ p, s, c, ph });
const steps = (from, to, st) => { const n = Math.max(1, Math.round((to - from) / st)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
/* panel in the XY plane (facing the viewer) */
const wall = (out, cx, cy, z, w, h, st, c, ph, th = 0.012) => {
  for (const x of steps(cx - w / 2, cx + w / 2, st)) for (const y of steps(cy - h / 2, cy + h / 2, st))
    B(out, [x, y, z], [st * 0.94, st * 0.94, th], c, typeof ph === "function" ? ph(x, y) : ph);
};
/* panel in the XZ plane (lying flat) */
const floor = (out, cx, y, cz, w, d, st, c, ph, th = 0.014) => {
  for (const x of steps(cx - w / 2, cx + w / 2, st)) for (const z of steps(cz - d / 2, cz + d / 2, st))
    B(out, [x, y, z], [st * 0.94, th, st * 0.94], c, ph);
};
const line = (out, a, b, n, sz, c, ph0, ph1) => {
  for (let i = 0; i < n; i++) { const t = i / (n - 1); B(out, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], [sz, sz, sz], c, ph0 + (ph1 - ph0) * t); }
};
const ball = (out, c, r, n, sz, col, ph) => {
  for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996; B(out, [c[0] + Math.cos(a) * q * r, c[1] + y * r, c[2] + Math.sin(a) * q * r], [sz, sz, sz], col, ph); }
};

/* A layered diamond (octahedron shell), the logo mark. yOff/xOff/ph/col are per-layer functions. */
const octa = (out, c, size, L, st, o = {}) => {
  for (let li = 0; li < L; li++) {
    const u = (li + 0.5) / L, y = -0.5 + u, w = (0.5 - Math.abs(y)) * size;
    const n = Math.max(4, Math.round((w * 4) / st));
    const dy = o.yOff ? o.yOff(li, u) : 0, dx = o.xOff ? o.xOff(li, u) : 0;
    const col = o.col ? o.col(li, u) : (li % 2 ? C.orange : C.orange2), ph = o.ph ? o.ph(li, u) : 0;
    const cx = [w, 0, -w, 0, w], cz = [0, w, 0, -w, 0];
    for (let k = 0; k < n; k++) {
      const t = (k / n) * 4, sd = Math.floor(t), f = t - sd;
      B(out, [c[0] + dx + cx[sd] + (cx[sd + 1] - cx[sd]) * f, c[1] + y * size + dy, c[2] + cz[sd] + (cz[sd + 1] - cz[sd]) * f],
        [st * 1.2, (size / L) * 0.82, st * 1.2], col, ph);
    }
  }
};

/* Business software: the diamond opens into separate layers, then blue links join them into one system. */
F.stack = () => {
  const out = [], L = 30, bands = 3, gap = 0.13;
  const band = (li) => Math.floor((li / L) * bands);
  /* three clean slices, one per step (order, stock, invoice), joined by a single blue spine */
  octa(out, [0, 0, 0], 0.74, L, 0.03, { yOff: (li) => (band(li) - 1) * gap, ph: (li) => band(li) * 0.3 });
  for (let k = 0; k < bands - 1; k++) {
    const yMid = -0.37 + ((k + 1) / bands) * 0.74 + (k - 0.5) * gap;
    line(out, [0, yMid - gap / 2, 0], [0, yMid + gap / 2, 0], 12, 0.02, C.blue, 0.2 + k * 0.3, 0.3 + k * 0.3);
  }
  return out;
};

/* AI & automation: small diamonds (requests) pass through the main diamond, which sends each on its way. */
F.swarm = () => {
  const out = [], ys = [0.3, 0, -0.3];
  ys.forEach((y, k) => {
    octa(out, [-0.4, y, 0], 0.13, 8, 0.022, { col: () => C.blue2, ph: () => k * 0.05 });
    line(out, [-0.32, y, 0], [-0.2, y * 0.25, 0], 16, 0.011, C.mist, 0.2, 0.3);
  });
  octa(out, [0, 0, 0], 0.4, 18, 0.028, { ph: (li, u) => 0.33 + u * 0.12 });
  ys.forEach((y, k) => {
    const mine = k === 1;
    line(out, [0.2, y * 0.25, 0], [0.32, y, 0], 16, 0.011, mine ? C.orange : C.mist, 0.56, 0.66);
    octa(out, [0.4, y, 0], mine ? 0.16 : 0.13, 8, 0.022, { col: (li) => (mine ? (li % 2 ? C.orange : C.orange2) : C.blue2), ph: () => (mine ? 0.74 : 0.66) });
  });
  return out;
};

/* Hardware & firmware: the diamond lies flat as a circuit board. Traces run from the chip out to the pads. */
F.board = () => {
  const out = [], st = 0.034;
  for (const x of steps(-0.5, 0.5, st)) for (const y of steps(-0.5, 0.5, st))
    if (Math.abs(x) + Math.abs(y) <= 0.5) B(out, [x, y, 0], [st * 0.94, st * 0.94, 0.022], C.navy, 0);
  for (const x of steps(-0.085, 0.085, 0.028)) for (const y of steps(-0.085, 0.085, 0.028))   // chip, itself a diamond
    if (Math.abs(x) + Math.abs(y) <= 0.086) B(out, [x, y, 0.03], [0.027, 0.027, 0.03], (Math.round((x + y) / 0.028) % 2 ? C.orange : C.orange2), 0.08);
  const pads = [[0.34, 0.06], [0.2, 0.2], [-0.06, 0.34], [-0.26, 0.14], [-0.34, -0.06], [-0.2, -0.2], [0.06, -0.34], [0.26, -0.14]];
  pads.forEach(([px, py], k) => {
    const ph = 0.2 + (k / pads.length) * 0.6, sx = Math.sign(px) * 0.1, sy = Math.sign(py) * 0.1;
    const horiz = Math.abs(px) > Math.abs(py), from = horiz ? [sx, py * 0.4] : [px * 0.4, sy], knee = horiz ? [px * 0.55, py] : [px, py * 0.55];
    line(out, [from[0], from[1], 0.022], [knee[0], knee[1], 0.022], 10, 0.012, C.blue2, ph, ph + 0.05);
    line(out, [knee[0], knee[1], 0.022], [px, py, 0.022], 8, 0.012, C.blue2, ph + 0.05, ph + 0.09);
    B(out, [px, py, 0.026], [0.034, 0.034, 0.02], C.orange, ph + 0.1);
  });
  return out;
};

/* 3D printing: a small production run. Nine parts print one after another on the bed. */
F.print = () => {
  const out = [];
  floor(out, 0, -0.2, 0, 0.96, 0.96, 0.06, C.navy, 0, 0.02);
  let i = 0;
  for (const z of [-0.3, 0, 0.3]) for (const x of [-0.3, 0, 0.3]) {
    const k = i++;
    octa(out, [x, -0.055, z], 0.25, 9, 0.026, { ph: (li, u) => 0.04 + (k / 9) * 0.62 + u * 0.26 });
  }
  return out;
};

/* Products: two products, joined. */
F.pair = () => {
  const out = [];
  octa(out, [-0.27, 0, 0], 0.42, 16, 0.028, { col: (li) => (li % 2 ? C.blue : C.blue2) });
  line(out, [-0.06, 0, 0], [0.06, 0, 0], 12, 0.014, C.mist, 0.3, 0.5);
  octa(out, [0.27, 0, 0], 0.42, 16, 0.028, { ph: (li, u) => 0.5 + u * 0.3 });
  return out;
};

/* Industries: one small diamond per industry, each linked to the centre. */
F.sectors = () => {
  const out = [], n = document.querySelectorAll(".ind-list li").length || 5;
  octa(out, [0, 0, 0], 0.32, 14, 0.026);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 0.38, y = Math.sin(a) * 0.38, ph = 0.1 + (k / n) * 0.75;
    line(out, [x * 0.45, y * 0.45, 0], [x * 0.8, y * 0.8, 0], 10, 0.011, C.mist, ph, ph + 0.06);
    octa(out, [x, y, 0], 0.15, 8, 0.022, { col: (li) => (li % 2 ? C.blue : C.blue2), ph: () => ph + 0.08 });
  }
  return out;
};

/* Approach: the diamond is built in six parts, one per step. */
F.build = () => {
  const out = [], L = 30, band = (li) => Math.floor((li / L) * 6);
  octa(out, [0, 0, 0], 0.8, L, 0.03, { yOff: (li) => (band(li) - 2.5) * 0.022, ph: (li) => 0.04 + band(li) * 0.15 });
  return out;
};

/* FAQ: a question mark; its dot is the diamond. */
F.ask = () => {
  const out = [], n = 34;
  for (let i = 0; i < n; i++) {
    const a = (200 - (i / (n - 1)) * 250) * Math.PI / 180;
    for (const z of [-0.035, 0.035]) B(out, [Math.cos(a) * 0.2, 0.2 + Math.sin(a) * 0.2, z], [0.062, 0.062, 0.066], i % 2 ? C.blue : C.blue2, (i / n) * 0.5);
  }
  const ex = Math.cos(-50 * Math.PI / 180) * 0.2, ey = 0.2 + Math.sin(-50 * Math.PI / 180) * 0.2;
  for (let i = 1; i <= 6; i++) for (const z of [-0.035, 0.035])
    B(out, [ex * (1 - i / 6), ey - (i / 6) * (ey + 0.14), z], [0.062, 0.062, 0.066], i % 2 ? C.blue : C.blue2, 0.5 + i * 0.03);
  octa(out, [0, -0.36, 0], 0.2, 10, 0.024, { ph: () => 0.78 });
  return out;
};

/* Contact: an envelope sealed with the diamond. */
F.mail = () => {
  const out = [];
  wall(out, 0, 0, 0, 0.86, 0.56, 0.034, C.navy, 0, 0.03);
  line(out, [-0.43, 0.28, 0.026], [0, -0.02, 0.026], 26, 0.018, C.mist, 0.2, 0.45);
  line(out, [0.43, 0.28, 0.026], [0, -0.02, 0.026], 26, 0.018, C.mist, 0.2, 0.45);
  octa(out, [0, -0.02, 0.07], 0.22, 10, 0.024, { ph: () => 0.6 });
  return out;
};

/* About: an idea given direction. An arrow draws itself and lands on the diamond. */
F.aim = () => {
  const out = [], n = 26;
  for (let i = 0; i < n; i++) for (const z of [-0.03, 0.03])
    B(out, [-0.46 + (i / (n - 1)) * 0.5, 0, z], [0.024, 0.05, 0.056], i % 2 ? C.blue : C.blue2, (i / n) * 0.45);
  for (const sgn of [-1, 1]) line(out, [0.06, 0, 0], [-0.07, sgn * 0.13, 0], 12, 0.034, C.blue, 0.45, 0.58);
  octa(out, [0.3, 0, 0], 0.36, 14, 0.026, { ph: (li, u) => 0.62 + u * 0.25 });
  return out;
};

/* About: business, purpose, partnership. Three diamonds that link up one by one. */
F.trio = () => {
  const out = [], cols = [[C.navy, C.navy], [C.blue, C.blue2], [C.orange, C.orange2]];
  [-0.33, 0, 0.33].forEach((x, k) => {
    octa(out, [x, 0, 0], 0.28, 12, 0.025, { col: (li) => cols[k][li % 2], ph: (li, u) => k * 0.32 + u * 0.1 });
    if (k) line(out, [x - 0.2, 0, 0], [x - 0.13, 0, 0], 8, 0.014, C.mist, k * 0.32 - 0.1, k * 0.32);
  });
  return out;
};

/* Four in a row, linked one by one: the four services, or the four stages of a production flow. */
F.quad = () => {
  const out = [], cols = [[C.navy, C.navy], [C.blue, C.blue2], [C.blue, C.blue2], [C.orange, C.orange2]];
  [-0.36, -0.12, 0.12, 0.36].forEach((x, k) => {
    octa(out, [x, 0, 0], 0.2, 10, 0.022, { col: (li) => cols[k][li % 2], ph: (li, u) => k * 0.24 + u * 0.08 });
    if (k) line(out, [x - 0.15, 0, 0], [x - 0.09, 0, 0], 7, 0.012, C.mist, k * 0.24 - 0.08, k * 0.24);
  });
  return out;
};

/* Contact: a conversation. One message, then a reply that carries the diamond. */
F.chat = () => {
  const out = [];
  wall(out, -0.12, 0.15, 0, 0.5, 0.26, 0.03, C.blue, 0, 0.03);
  for (const [x, y] of [[-0.3, 0, 0], [-0.33, -0.03], [-0.36, -0.06]]) B(out, [x, y, 0], [0.034, 0.034, 0.03], C.blue, 0.02);
  [-0.24, -0.12, 0].forEach((x, k) => B(out, [x, 0.15, 0.03], [0.05, 0.05, 0.03], C.paper, 0.14 + k * 0.08));
  wall(out, 0.12, -0.15, 0.06, 0.5, 0.26, 0.03, C.navy, 0.45, 0.03);
  for (const [x, y] of [[0.3, -0.3], [0.33, -0.33], [0.36, -0.36]]) B(out, [x, y, 0.06], [0.034, 0.034, 0.03], C.navy, 0.47);
  octa(out, [0.12, -0.15, 0.12], 0.17, 9, 0.022, { ph: () => 0.74 });
  return out;
};

F.cloud = () => Array.from({ length: COUNT }, (_, i) => {
  const y = 1 - (i / (COUNT - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = 0.5 + ((i * 7919) % 100) / 160;
  return { p: [Math.cos(a) * r * d, y * d, Math.sin(a) * r * d], s: [0.012, 0.012, 0.012], c: C.orange2, ph: 0 };
});

/* Fit a formation to exactly COUNT blocks, ordered bottom-up then around, so neighbours stay neighbours when morphing */
function pack(list) {
  let l = list;
  if (l.length > COUNT) { const k = l.length / COUNT; l = Array.from({ length: COUNT }, (_, i) => l[Math.floor(i * k)]); }
  else { const base = l.length; l = l.slice(); for (let i = base; i < COUNT; i++) l.push(l[(i * 37) % base]); }
  l.sort((a, b) => a.p[1] - b.p[1] || Math.atan2(a.p[2], a.p[0]) - Math.atan2(b.p[2], b.p[0]));
  const o = { pos: new Float32Array(COUNT * 3), scl: new Float32Array(COUNT * 3), col: new Float32Array(COUNT * 3), ph: new Float32Array(COUNT) };
  const col = new THREE.Color();
  l.forEach((b, i) => { o.pos.set(b.p, i * 3); o.scl.set(b.s, i * 3); col.setHex(b.c); o.col.set([col.r, col.g, col.b], i * 3); o.ph[i] = b.ph; });
  return o;
}

/* ---------- renderer ---------- */
let renderer, canvas;
try {
  canvas = document.createElement("canvas");
  canvas.className = "gl";
  canvas.setAttribute("aria-hidden", "true");
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  document.body.appendChild(canvas);
} catch (e) { renderer = null; }

if (renderer) {
  document.documentElement.classList.add("has-3d");
  const forms = Object.fromEntries(Object.keys(F).map((k) => [k, pack(F[k]())]));
  const byPanel = { "work-software": "stack", "work-ai": "swarm", "work-devices": "board", "work-fabrication": "print" };
  /* per shape: slot fill, tilt, and the gentle side-to-side turn (centre, swing) */
  const POSE = { diamond: [0.92, 0.22, 0.6, 0.75], stack: [0.9, 0.24, 0.6, 0.6], swarm: [0.95, 0.16, 0, 0.3], board: [0.86, -0.5, 0, 0.45], print: [0.8, 0.55, 0.5, 0.35], pair: [0.98, 0.2, 0, 0.35], sectors: [0.98, 0.12, 0, 0.25], build: [0.9, 0.22, 0.6, 0.6], ask: [0.95, 0.1, 0, 0.45], aim: [0.98, 0.14, 0, 0.3], chat: [0.95, 0.12, 0, 0.35], quad: [0.98, 0.16, 0, 0.3], trio: [0.98, 0.16, 0, 0.3], mail: [0.95, 0.12, 0, 0.4] };
  const panels = [...document.querySelectorAll(".panel")];
  for (const [sel, shape] of [[".print", "diamond"], [".stage", "stage"]]) { const e = document.querySelector(sel); if (e) e.dataset.gl = shape; }
  const slots = [...document.querySelectorAll("[data-gl]")];
  let active = null, offX = 0, offY = 0, cx = 0, cy = 0;

  /* drag a slot to turn the object; it eases back a few seconds after release */
  let uX = 0, uY = 0, drag = null, released = 0;
  for (const e of slots) {
    e.addEventListener("pointerdown", (ev) => { drag = { x: ev.clientX, y: ev.clientY, touch: ev.pointerType === "touch" }; e.setPointerCapture(ev.pointerId); e.classList.add("is-drag"); });
    e.addEventListener("pointermove", (ev) => {
      if (!drag) return;
      uY += (ev.clientX - drag.x) * 0.012;
      if (!drag.touch) uX = Math.max(-1.1, Math.min(1.1, uX + (ev.clientY - drag.y) * 0.012));
      drag.x = ev.clientX; drag.y = ev.clientY;
    });
    const end = () => { if (drag) { drag = null; released = performance.now(); e.classList.remove("is-drag"); } };
    e.addEventListener("pointerup", end); e.addEventListener("pointercancel", end);
  }

  const scene = new THREE.Scene();
  const FOV = 26;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c4dc, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc0ff, 0.9); scene.add(rim);

  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.06 }), COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh); scene.add(group);

  /* live state */
  const cur = { pos: new Float32Array(COUNT * 3), scl: new Float32Array(COUNT * 3), col: new Float32Array(COUNT * 3) };
  const from = { pos: new Float32Array(COUNT * 3), scl: new Float32Array(COUNT * 3), col: new Float32Array(COUNT * 3) };
  const vis = new Float32Array(COUNT).fill(1);
  let to = forms.diamond, name = "diamond", morph = 1, W = 0, H = 0, shown = 0, rotY = 0.6, rotX = 0.22, last = performance.now(), drawn = true;
  for (const k of ["pos", "scl", "col"]) { cur[k].set(forms.cloud[k]); from[k].set(forms.cloud[k]); }
  morph = reduce ? 1 : 0;

  const go = (n) => { if (n === name) return; name = n; to = forms[n]; for (const k of ["pos", "scl", "col"]) from[k].set(cur[k]); morph = reduce ? 1 : 0; };

  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    const d = H / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.aspect = W / H; camera.position.set(0, 0, d); camera.far = d * 4; camera.updateProjectionMatrix();
    key.position.set(d * 0.5, d * 0.9, d); rim.position.set(-d, d * 0.2, -d * 0.4);
  }
  addEventListener("resize", resize); resize();

  const seen = (r) => Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)) / Math.max(1, Math.min(r.height, H));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const dummy = new THREE.Object3D(), col = new THREE.Color();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.hidden) return;

    /* which slot holds the object, and what should it be */
    let slot = null, el = null, best = 0.02, prog = 1, target = 0;
    for (const e of slots) { const r = e.getBoundingClientRect(); if (!r.width) continue; const v = seen(r); if (v > best) { best = v; slot = r; el = e; } }
    if (el) {
      target = Math.min(1, best * 1.4);
      let shape = el.dataset.gl, tr = null;
      if (shape === "stage") {
        const line = H * 0.55;
        let p = panels.find((x) => { const r = x.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
        if (!p) p = panels[0].getBoundingClientRect().top > line ? panels[0] : panels[panels.length - 1];
        shape = byPanel[p.id];
        const r = p.getBoundingClientRect();
        prog = Math.min(1, Math.max(0, (line - r.top) / (r.height * 0.8))) * 1.1;
      } else if (el.dataset.glTrack && (tr = document.querySelector(el.dataset.glTrack))) {
        if (W < 900) tr = el;   /* phones: no sticky column, so the slot's own position drives the build */
        const r = tr.getBoundingClientRect();
        prog = Math.min(1, Math.max(0, tr === el ? (H * 0.9 - r.top) / (H * 0.45) : (H * 0.72 - r.top) / (r.height * 0.9))) * 1.1;
      }
      if (reduce) prog = 1;
      go(shape);
    }
    shown += (target - shown) * Math.min(1, dt * 6);
    /* the canvas is hidden whenever nothing is drawn, so an idle canvas can never cover the page */
    if (!slot || shown < 0.004) { if (drawn) { renderer.clear(); drawn = false; canvas.style.visibility = "hidden"; } return; }
    if (!drawn) { drawn = true; canvas.style.visibility = ""; }

    /* place the object in its slot (world units are CSS pixels at z = 0) */
    const pose = POSE[name];
    const size = Math.min(slot.width, slot.height) * pose[0];
    /* when the object changes slot it glides across instead of jumping */
    const nx = slot.left + slot.width / 2 - W / 2, ny = H / 2 - (slot.top + slot.height / 2);
    if (el !== active) { if (active && shown > 0.2 && !reduce) { offX = cx - nx; offY = cy - ny; } active = el; }
    const dk = Math.exp(-dt * 4.5); offX *= dk; offY *= dk;
    cx = nx + offX; cy = ny + offY;
    group.position.set(cx, cy, 0);
    group.scale.setScalar(size * (0.6 + 0.4 * shown));
    const t = now / 1000;
    const wantY = reduce ? pose[2] : pose[2] + Math.sin(t * 0.32) * pose[3];
    rotY += (wantY - rotY) * Math.min(1, dt * 2.5);
    rotX += (pose[1] - rotX) * Math.min(1, dt * 2.5);
    if (!drag && now - released > 2500) { const d = Math.exp(-dt * 1.2); uX *= d; uY *= d; }
    group.rotation.set(rotX + uX, rotY + uY, 0);
    mesh.material.opacity = shown;

    /* blocks: travel from the old shape to the new one in a wave, then appear step by step with scroll */
    if (morph < 1) morph = Math.min(1, morph + dt / 1.7);
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3, k = ease(Math.min(1, Math.max(0, morph * 1.5 - (i / COUNT) * 0.5)));
      const lift = Math.sin(k * Math.PI) * 0.12;
      for (let a = 0; a < 3; a++) {
        cur.pos[i3 + a] = from.pos[i3 + a] + (to.pos[i3 + a] - from.pos[i3 + a]) * k;
        cur.scl[i3 + a] = from.scl[i3 + a] + (to.scl[i3 + a] - from.scl[i3 + a]) * k;
        cur.col[i3 + a] = from.col[i3 + a] + (to.col[i3 + a] - from.col[i3 + a]) * k;
      }
      const want = Math.min(1, Math.max(0, (prog - to.ph[i]) * 9));
      vis[i] += (want - vis[i]) * Math.min(1, dt * 7);
      const v = vis[i] * shown;
      dummy.position.set(cur.pos[i3] * (1 + lift), cur.pos[i3 + 1] * (1 + lift) + (1 - vis[i]) * 0.06, cur.pos[i3 + 2] * (1 + lift));
      dummy.scale.set(cur.scl[i3] * v, cur.scl[i3 + 1] * v, cur.scl[i3 + 2] * v);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, col.setRGB(cur.col[i3], cur.col[i3 + 1], cur.col[i3 + 2]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

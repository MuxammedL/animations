// Referans: chande-chips.js (Intro'daki iki yuvarlak çerçeve).
// • SARI = BAĞLANTI: sinyal dalgası. Çizgi üzerinde büyük / küçük boncuklar sağa doğru
//   adım adım itilir (ortadan geçerken sıkışır, kenarda çizgiye gömülür). Çizgi bir LASTİK:
//   imleç dokununca çekilir, kurtulunca titreşip söner (yay zinciri simülasyonu).
// • YEŞİL = AĞIZ: 9 hazır ifade. Her birinin KAPALI ve AÇIK (gülen) hâli var; gülme miktarı
//   scroll ile sürekli değişir (yay ile, biraz taşıp geri gelir) + ara sıra küçük rastgele
//   hareketler. Ağız imlece doğru hafifçe kayar; imleç yaklaşınca ağzını açıp "ısırır".
// Koordinatlar tasarım birimi: iç kutu 278 × 54 (sarı), 184 × 54 (yeşil).

const NS = "http://www.w3.org/2000/svg";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export const CHIPS_CONFIG = {
  idleMin: 1.8, // sn: iki küçük hareket arası
  idleMax: 4,
  spring: 170, // kapalı <-> gülen yay sertliği
  waveSpeed: 1.7, // sn: dalganın bir adımı
  sclera: "#f8e7bf", // ağız içi
  ink: "#151611", // dişler
};

/* ------------------------------------------------------------- dalga (sarı) */
const WAVE = { x0: -8, x1: 286, line: 0.5, step: 44, first: 51, push: 0.55 };

function wavePath(t: number, yAt: (x: number) => number) {
  const period = Math.max(0.3, CHIPS_CONFIG.waveSpeed);
  const k = (t / period) % 1;
  const shift = smooth(clamp01(k / WAVE.push)) * WAVE.step; // it ... sonra dur
  const A = WAVE.first;
  const B = A + 4 * WAVE.step;
  const blobs: { c: number; H: number; W: number }[] = [];
  for (let i = -1; i <= 4; i++) {
    const c = A + i * WAVE.step + shift;
    if (c <= A || c >= B) continue;
    const u = (c - A) / (B - A);
    const edge = smooth(clamp01(Math.min(u, 1 - u) / 0.25)); // kenarlarda sıfıra iner
    const big = 0.5 - 0.5 * Math.cos(4 * Math.PI * u); // 95 / 183'te büyük, ortada küçük
    blobs.push({ c, H: edge * (4.9 + 5 * big), W: Math.max(1, edge * (11.5 + 9 * big)) });
  }
  const half = (x: number) => {
    let h = WAVE.line;
    for (const b of blobs) {
      const v = (x - b.c) / b.W;
      if (Math.abs(v) < 1) h = Math.max(h, WAVE.line + Math.max(0, b.H - WAVE.line) * Math.cos((v * Math.PI) / 2) ** 2);
    }
    return h;
  };
  const top: string[] = [];
  const bot: string[] = [];
  for (let x = WAVE.x0; x <= WAVE.x1; x += 1) {
    const h = half(x);
    const y = yAt(x);
    top.push(`${x},${(y - h).toFixed(2)}`);
    bot.push(`${x},${(y + h).toFixed(2)}`);
  }
  return `M${top.join("L")}L${bot.reverse().join("L")}Z`;
}

/* -------------------------------------------------------------- ağız (yeşil) */
// lx ly rx ry = sol / sağ köşe · up / low = üst / alt dudak kavisi (eksi = yukarı)
// upX / lowX = kavis tepesinin yatay kayması · teeth, tongue 0..1 · tx dil kayması · dots köşe noktaları
type Mouth = { lx: number; ly: number; rx: number; ry: number; up: number; low: number; upX: number; lowX: number; teeth: number; tongue: number; tx: number; dots: number; upline: number };
type Stage = Mouth & { delay?: Partial<Record<keyof Mouth, [number, number]>> };
type Act = { dur: number; fn: (k: number, s: number) => Partial<Mouth> };
type Preset = { label: string; closed: Mouth; open: Mouth; stages?: Stage[]; buck?: boolean; talk?: { on: [number, number]; off: [number, number] }; idleClosed: Act[]; idleOpen: Act[] };

const BASE: Mouth = { lx: -30, ly: 0, rx: 30, ry: 0, up: 0, low: 0, upX: 0, lowX: 0, teeth: 0, tongue: 0, tx: 0, dots: 1, upline: 1 };
const KEYS = Object.keys(BASE) as (keyof Mouth)[];
const shape = (o: Partial<Mouth>): Mouth => ({ ...BASE, ...o });
const wave = (k: number, n = 1) => Math.sin(Math.PI * k * n);
const bell = (k: number) => Math.sin(Math.PI * k);
const LINE = shape({ lx: -37.5, rx: 37.5 }); // kapalı: ortada düz çizgi

export const PRESETS: Record<string, Preset> = {
  swoosh: {
    label: "Swoosh",
    closed: LINE,
    open: shape({ lx: -64, ly: 5, rx: 64, ry: -16, up: 13, upX: -20, low: 13, lowX: -20 }),
    idleClosed: [{ dur: 900, fn: (k) => ({ up: 4 * bell(k), low: 4 * bell(k), ry: -4 * bell(k) }) }],
    idleOpen: [
      { dur: 1000, fn: (k) => ({ lx: -4 * bell(k), rx: 4 * bell(k), up: 3.5 * bell(k), low: 3.5 * bell(k) }) },
      { dur: 700, fn: (k) => { const w = 3 * wave(k, 4) * (1 - k); return { up: w, low: w }; } },
    ],
  },
  gape: {
    label: "Gape",
    closed: LINE,
    open: shape({ lx: -56, ly: 6, rx: 60, ry: -16, up: -4, upX: 10, low: 22, lowX: -6, tongue: 1 }),
    idleClosed: [{ dur: 900, fn: (k) => ({ low: 4 * bell(k) }) }],
    idleOpen: [
      { dur: 1400, fn: (k) => { const a = Math.abs(Math.sin(k * 21) * Math.sin(k * 6.7)); return { low: -10 * (1 - a), up: 3 * (1 - a) }; } },
      { dur: 800, fn: (k) => ({ tx: 7 * wave(k, 3) }) },
    ],
  },
  buck: {
    label: "Buck teeth",
    buck: true,
    closed: LINE,
    open: shape({ lx: -64, ly: 4, rx: 62, ry: -14, up: 1, low: 17, lowX: -10, teeth: 1 }),
    idleClosed: [{ dur: 900, fn: (k) => ({ low: 4 * bell(k) }) }],
    idleOpen: [
      { dur: 1000, fn: (k) => ({ low: -6 * Math.abs(wave(k, 3)) }) },
      { dur: 900, fn: (k) => ({ lx: -4 * bell(k), rx: 4 * bell(k) }) },
    ],
  },
  grin: {
    label: "Grin",
    // gülümseme ilkeleri: köşeler önden (sağ önce, asimetrik), önce hafif büzüp sonra açılır,
    // dudaklar ayrılır ve dişler tam aralıkta görünür, hızlı açılır yavaş kapanır
    closed: LINE,
    stages: [
      LINE,
      shape({ lx: -37.5, rx: 37.5, up: 14, low: 14 }),
      shape({ lx: -35.5, ly: 0.6, rx: 35.5, ry: 0.4, up: 12, low: 12 }),
      Object.assign(shape({ lx: -18.8, ly: 0.5, rx: 37, ry: -7.9, up: 0, low: 18.5, teeth: 1 }), {
        delay: { rx: [0, 0.6], ry: [0, 0.6], lx: [0.1, 0.75], ly: [0.1, 0.75], up: [0.22, 0.95], low: [0.12, 1], teeth: [0.2, 0.5] },
      }) as Stage,
    ],
    open: shape({ lx: -18.8, ly: 0.5, rx: 37, ry: -7.9, low: 18.5, teeth: 1 }),
    idleClosed: [
      { dur: 900, fn: (k) => ({ low: 7 * bell(k) }) },
      { dur: 650, fn: (k, s) => ({ ry: -6 * s * bell(k), ly: 2 * s * bell(k) }) },
    ],
    idleOpen: [
      { dur: 800, fn: (k) => ({ low: 3.2 * wave(k, 6) * (1 - k) }) },
      { dur: 1200, fn: (k) => ({ low: -5 * bell(k), ry: 4 * bell(k), teeth: -0.7 * bell(k) }) },
    ],
  },
  talk: {
    label: "Talk",
    closed: LINE,
    open: shape({ lx: -46, rx: 46, low: 20 }),
    talk: { on: [2.6, 4.2], off: [1.2, 2.2] }, // konuş ... sus ... konuş
    idleClosed: [{ dur: 900, fn: (k) => ({ low: 4 * Math.abs(wave(k, 2)) }) }],
    idleOpen: [],
  },
  laugh: {
    label: "Laugh",
    closed: LINE,
    open: shape({ lx: -32, ly: -3, rx: 32, ry: -3, up: -1, low: 20, teeth: 1, tongue: 0.7 }),
    idleClosed: [{ dur: 700, fn: (k) => ({ low: 4 * Math.abs(wave(k, 2)) * (1 - k * 0.5), ly: -1.5 * bell(k), ry: -1.5 * bell(k) }) }],
    idleOpen: [
      { dur: 1300, fn: (k) => { const b = Math.abs(wave(k, 4)) * (1 - k * 0.6); return { low: -7 * b, ly: 3 * b, ry: 3 * b, tongue: -0.3 * b }; } },
      { dur: 900, fn: (k) => ({ lx: -3 * bell(k), rx: 3 * bell(k), low: 3 * bell(k) }) },
    ],
  },
  whistle: {
    label: "Whistle",
    closed: shape({ lx: -14, rx: 14 }),
    open: shape({ lx: -7, rx: 7, up: -7.5, low: 7.5, dots: 0.6 }),
    idleClosed: [{ dur: 800, fn: (k) => ({ lx: 5 * bell(k), rx: -5 * bell(k), up: -3 * bell(k), low: 2 * bell(k) }) }],
    idleOpen: [
      { dur: 1100, fn: (k) => { const b = wave(k, 3) * (1 - k * 0.3); return { lx: -1.6 * b, rx: 1.6 * b, up: -1.6 * b, low: 1.6 * b }; } },
      { dur: 700, fn: (k) => ({ lx: 3.5 * bell(k), rx: -3.5 * bell(k), up: 3.5 * bell(k), low: -3.5 * bell(k) }) },
    ],
  },
  smirk: {
    label: "Smirk",
    closed: LINE,
    open: shape({ lx: -24, ly: 2, rx: 30, ry: -10, low: 8, lowX: 12, teeth: 1 }),
    idleClosed: [{ dur: 700, fn: (k, s) => ({ ry: -5 * bell(k) * (s > 0 ? 1 : 0), ly: -5 * bell(k) * (s < 0 ? 1 : 0) }) }],
    idleOpen: [
      { dur: 1300, fn: (k) => { const b = bell(k); return { ly: -11 * b, ry: 9 * b, lowX: -24 * b }; } },
      { dur: 600, fn: (k) => ({ ry: -3 * wave(k, 2), low: 2 * bell(k) }) },
    ],
  },
  cheeky: {
    label: "Cheeky",
    closed: LINE,
    open: shape({ lx: -30, ly: -2, rx: 30, ry: -2, low: 11, tongue: 1 }),
    idleClosed: [{ dur: 800, fn: (k) => ({ tongue: 0.9 * bell(k) }) }],
    idleOpen: [
      { dur: 1200, fn: (k) => ({ tx: 6 * wave(k, 4) * (1 - k * 0.4) }) },
      { dur: 900, fn: (k) => ({ tongue: -0.85 * bell(k) }) },
    ],
  },
};

const mix = (a: Mouth, b: Mouth, t: number) => {
  const o = { ...a };
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
};
// Çok aşamalı: s 0..1 aşamalara bölünür; hedef aşamada `delay` olan anahtar sadece [a, b] aralığında oynar
function mixStages(stages: Stage[], s: number) {
  const n = stages.length - 1;
  const x = Math.min(n, Math.max(0, s * n));
  const i = Math.min(n - 1, Math.floor(x));
  const A = stages[i];
  const B = stages[i + 1];
  const t = x - i;
  const o = { ...BASE };
  for (const k of KEYS) {
    const [a, b] = B.delay?.[k] || [0, 1];
    const tk = smooth(clamp01((t - a) / Math.max(0.01, b - a)));
    const extra = s > 1 && i === n - 1 ? (s - 1) * n : s < 0 && i === 0 ? s * n : 0; // yay taşması
    o[k] = A[k] + (B[k] - A[k]) * (tk + extra);
  }
  return o;
}

type P = [number, number];
function mouthPaths(m: Mouth, buck?: boolean) {
  const L: P = [m.lx, m.ly];
  const R: P = [m.rx, m.ry];
  const mid: P = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2];
  const cu: P = [mid[0] + m.upX, mid[1] + 2 * m.up];
  const cl: P = [mid[0] + m.lowX, mid[1] + 2 * m.low];
  const q = (P0: P, C: P, P1: P, t: number): P => [
    (1 - t) ** 2 * P0[0] + 2 * t * (1 - t) * C[0] + t * t * P1[0],
    (1 - t) ** 2 * P0[1] + 2 * t * (1 - t) * C[1] + t * t * P1[1],
  ];
  const f = (v: number) => v.toFixed(2);
  const pt = (p: P) => `${f(p[0])},${f(p[1])}`;
  const down = (p: P, h: number): P => [p[0], p[1] + h];
  const upper = `M${pt(L)}Q${pt(cu)} ${pt(R)}`;
  const lower = m.upline < 0.999 || Math.abs(m.low - m.up) > 0.1 || Math.abs(m.low) > 0.05 ? `M${pt(L)}Q${pt(cl)} ${pt(R)}` : "";
  const inside = `M${pt(L)}Q${pt(cu)} ${pt(R)}Q${pt(cl)} ${pt(L)}Z`;
  // dişler üst dudağa bağlı, ağız içine göre kırpılır: sadece dudak aralığında görünür
  let teeth = "";
  if (m.teeth > 0.01) {
    const TOOTH = 9;
    if (buck) {
      const [a, b, c] = [0.42, 0.5, 0.58].map((t) => q(L, cu, R, t));
      teeth = `M${pt(a)}L${pt(down(a, TOOTH))}L${pt(down(c, TOOTH))}L${pt(c)}M${pt(b)}L${pt(down(b, TOOTH))}`;
    } else {
      teeth = `M${pt(down(L, TOOTH))}Q${pt(down(cu, TOOTH))} ${pt(down(R, TOOTH))}`;
      for (const t of [0.3, 0.45, 0.6, 0.75]) {
        const a = q(L, cu, R, t);
        teeth += `M${pt(a)}L${pt(down(a, TOOTH))}`;
      }
    }
  }
  let tongue = "";
  const tg = clamp01(m.tongue);
  if (tg > 0.02) {
    const shift = m.tx / Math.max(1, R[0] - L[0]);
    const a = q(L, cl, R, 0.36 + shift);
    const b = q(L, cl, R, 0.64 + shift);
    const c = q(L, cl, R, 0.5 + shift);
    const drop = 3 + 9 * tg;
    tongue = `M${pt(a)}C${pt(down(a, drop))} ${pt(down(b, drop))} ${pt(b)}M${pt(c)}L${pt(down(c, drop * 0.55))}`;
  }
  return { upper, lower, inside, teeth, tongue, L, R };
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  parent.append(n);
  return n;
}

/** İki çerçeveye ikonları kurar. presetRef.current değişince ağız yeni ifadeye geçer. */
export function mountChips(yellow: HTMLElement, green: HTMLElement, getPreset: () => string) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const uid = Math.random().toString(36).slice(2, 7);

  // --- dalga
  const ysvg = el("svg", { class: "signal-chips__icon", viewBox: "0 -27 278 54", "aria-hidden": "true" }, yellow);
  const grad = el("linearGradient", { id: `wg${uid}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 278, y2: 0 }, el("defs", {}, ysvg));
  for (const [o, c] of [[0, "#fab700"], [0.2, "currentColor"], [0.8, "currentColor"], [1, "#fab700"]] as const) el("stop", { offset: o, "stop-color": c }, grad);
  const waveEl = el("path", { fill: `url(#wg${uid})` }, ysvg);

  // --- ağız
  const msvg = el("svg", { class: "signal-chips__icon", viewBox: "-92 -27 184 54", "aria-hidden": "true" }, green);
  const g = el("g", { fill: "none", stroke: "currentColor", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, msvg);
  const mouth = {
    inside: el("path", { fill: CHIPS_CONFIG.sclera, stroke: "none" }, g),
    upper: el("path", {}, g),
    lower: el("path", {}, g),
    teeth: el("path", { stroke: CHIPS_CONFIG.ink, "clip-path": `url(#mc${uid})` }, g),
    tongue: el("path", {}, g),
    clip: el("path", {}, el("clipPath", { id: `mc${uid}` }, el("defs", {}, msvg))),
    dl: el("circle", { r: 3, fill: "currentColor", stroke: "none" }, msvg),
    dr: el("circle", { r: 3, fill: "currentColor", stroke: "none" }, msvg),
  };
  const preset = () => PRESETS[getPreset()] || PRESETS.grin;
  const drawMouth = (m: Mouth) => {
    const p = mouthPaths(m, preset().buck);
    const ul = clamp01(m.upline);
    mouth.upper.setAttribute("d", ul > 0.005 ? p.upper : "");
    mouth.lower.setAttribute("d", p.lower);
    mouth.clip.setAttribute("d", p.inside);
    mouth.inside.setAttribute("d", p.inside);
    mouth.teeth.setAttribute("d", p.teeth);
    mouth.teeth.setAttribute("stroke-opacity", clamp01(m.teeth).toFixed(3));
    mouth.tongue.setAttribute("d", p.tongue);
    const r = (3 * clamp01(m.dots)).toFixed(2);
    for (const [c, pt] of [[mouth.dl, p.L], [mouth.dr, p.R]] as const) {
      c.setAttribute("cx", pt[0].toFixed(2));
      c.setAttribute("cy", pt[1].toFixed(2));
      c.setAttribute("r", r);
    }
  };

  if (reduced) {
    waveEl.setAttribute("d", wavePath(0, () => 0));
    drawMouth(preset().open);
    return () => {
      ysvg.remove();
      msvg.remove();
    };
  }
  drawMouth(preset().closed);

  // konuşma döngüsü: rastgele uzunlukta konuş / sus
  let talkCycle: { t0: number; on: number; off: number } | null = null;
  const rnd = ([a, b]: [number, number]) => a + Math.random() * (b - a);
  const talkAmt = (t: number, cfg: NonNullable<Preset["talk"]>) => {
    if (!talkCycle || t > talkCycle.t0 + talkCycle.on + talkCycle.off)
      talkCycle = { t0: talkCycle && t - talkCycle.t0 < 10 ? talkCycle.t0 + talkCycle.on + talkCycle.off : t, on: rnd(cfg.on), off: rnd(cfg.off) };
    const x = t - talkCycle.t0;
    if (x > talkCycle.on) return 0;
    const env = smooth(clamp01(x / 0.35)) * smooth(clamp01((talkCycle.on - x) / 0.4));
    return env * (0.35 + 0.65 * Math.abs(Math.sin(x * 5.2) * Math.sin(x * 1.7 + 1.2))); // hece ritmi
  };

  // --- lastik çizgi: N parçalı yay zinciri, iki ucu sabit
  const STR = { n: 24, tension: 22000, damp: 7, grab: 5, snap: 8 };
  const SX = (i: number) => WAVE.x0 + ((WAVE.x1 - WAVE.x0) * i) / STR.n;
  const sy = new Float32Array(STR.n + 1);
  const sv = new Float32Array(STR.n + 1);
  const pull = { on: false, x: 0, y: 0, ly: null as number | null };
  const stringY = (x: number) => {
    const f = clamp01((x - WAVE.x0) / (WAVE.x1 - WAVE.x0)) * STR.n;
    const i = Math.min(STR.n - 1, Math.floor(f));
    return sy[i] + (sy[i + 1] - sy[i]) * (f - i);
  };
  const stepString = (dt: number) => {
    const sub = Math.ceil(dt / 0.002);
    const h = dt / sub;
    for (let k = 0; k < sub; k++) {
      for (let i = 1; i < STR.n; i++) sv[i] += (STR.tension * (sy[i - 1] - 2 * sy[i] + sy[i + 1]) - STR.damp * sv[i]) * h;
      for (let i = 1; i < STR.n; i++) sy[i] += sv[i] * h;
    }
    if (pull.on) {
      // bir noktadan çekiliyor: çizgi imleçten geçen üçgen olur
      for (let i = 1; i < STR.n; i++) {
        const x = SX(i);
        const w = x < pull.x ? (x - WAVE.x0) / (pull.x - WAVE.x0) : (WAVE.x1 - x) / (WAVE.x1 - pull.x);
        const y = pull.y * w;
        sv[i] = (y - sy[i]) / Math.max(dt, 1e-3);
        sy[i] = y;
      }
    }
  };

  // --- imleç
  const FOLLOW = { x: 14, y: 5, idle: 2500, ease: 6 };
  const mouse = { dx: 0, dy: 0, t: 0, on: false, cx: -1e4, cy: -1e4 };
  const look = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    // lastik
    const r = ysvg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 278;
    const y = ((e.clientY - r.top) / r.height) * 54 - 27;
    const inX = x > 4 && x < 274;
    if (pull.on) {
      if (!inX || Math.abs(y) > STR.snap) pull.on = false; // çok çekildi: kurtulur, geri seker
      else Object.assign(pull, { x, y });
    } else if (inX && Math.abs(y) < 27) {
      const s0 = stringY(x);
      const crossed = pull.ly != null && (pull.ly - s0) * (y - s0) < 0;
      if (Math.abs(y - s0) < STR.grab || crossed) Object.assign(pull, { on: true, x, y: Math.max(-STR.snap, Math.min(STR.snap, y)) });
    }
    pull.ly = inX && Math.abs(y) < 27 ? y : null;
    // ağız takibi
    const gr = green.getBoundingClientRect();
    const nx = (e.clientX - (gr.left + gr.width / 2)) / (innerWidth * 0.5);
    const ny = (e.clientY - (gr.top + gr.height / 2)) / (innerHeight * 0.5);
    mouse.dx = FOLLOW.x * Math.max(-1, Math.min(1, nx));
    mouse.dy = FOLLOW.y * Math.max(-1, Math.min(1, ny));
    mouse.t = performance.now();
    mouse.on = true;
    mouse.cx = e.clientX;
    mouse.cy = e.clientY;
    kick();
  };
  addEventListener("pointermove", onMove, { passive: true });

  // --- ısırma: imleç yaklaşınca ağız açılır, sonra kapanıp bir kez çiğner; uzaklaşınca sıfırlanır
  const EAT = { near: 0.45, far: 0.9, open: 650, chomp: 520 };
  const EAT_OPEN = shape({ lx: -27, rx: 27, up: -11, low: 15 });
  const eat = { phase: null as null | "open" | "chomp" | "full", t0: 0, k: 0 };
  const updateEat = (now: number) => {
    if (!mouse.on) return;
    const r = green.getBoundingClientRect();
    const ex = Math.max(0, Math.abs(mouse.cx - (r.left + r.width / 2)) - r.width / 2);
    const ey = Math.max(0, Math.abs(mouse.cy - (r.top + r.height / 2)) - r.height / 2);
    const d = Math.hypot(ex, ey) / r.width;
    if (!eat.phase && d < EAT.near) Object.assign(eat, { phase: "open", t0: now });
    else if (eat.phase && d > EAT.far) eat.phase = null;
    else if (eat.phase === "open" && now - eat.t0 > EAT.open) Object.assign(eat, { phase: "chomp", t0: now });
    else if (eat.phase === "chomp" && now - eat.t0 > EAT.chomp) eat.phase = "full";
  };

  let waveT = 0;
  let lastScroll = 0;
  let raf = 0;
  let inView = false;
  let s = 0; // 0 kapalı ... 1 gülen (yay)
  let v = 0;
  let goal = 0;
  let last = 0;
  let act: (Act & { t0: number; sgn: number }) | null = null;
  let lastPreset = getPreset();
  const idleGap = () => (CHIPS_CONFIG.idleMin + Math.random() * Math.max(0, CHIPS_CONFIG.idleMax - CHIPS_CONFIG.idleMin)) * 1000;
  let nextAct = performance.now() + idleGap();

  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    // dalga: scroll sırasında duraklama atlanır, boncuklar kesintisiz itilir
    const period = Math.max(0.3, CHIPS_CONFIG.waveSpeed);
    waveT += dt;
    if (now - lastScroll < 180 && (waveT / period) % 1 > WAVE.push) waveT = Math.ceil(waveT / period) * period;
    stepString(dt);
    waveEl.setAttribute("d", wavePath(waveT, stringY));

    const pr = preset();
    if (getPreset() !== lastPreset) {
      lastPreset = getPreset();
      act = null;
    }
    // hızlı aç (sert, biraz taşar), yavaş kapa (yumuşak)
    const opening = goal > s;
    const k = Math.max(20, CHIPS_CONFIG.spring) * (opening ? 1 : 0.55);
    const z = opening ? 0.55 : 0.8;
    v += (k * (goal - s) - 2 * z * Math.sqrt(k) * v) * dt;
    s += v * dt;
    const open = pr.talk ? s * talkAmt(now / 1000, pr.talk) : s;
    let m = pr.stages ? mixStages(pr.stages, s) : mix(pr.closed, pr.open, open);
    if (act) {
      const t = clamp01((now - act.t0) / act.dur);
      const d = act.fn(t, act.sgn);
      for (const key in d) m[key as keyof Mouth] += d[key as keyof Mouth]!;
      if (t >= 1) {
        act = null;
        nextAct = now + idleGap();
      }
    } else if (now > nextAct && Math.abs(goal - s) < 0.03 && Math.abs(v) < 0.1) {
      const list = goal >= 0.5 ? pr.idleOpen : pr.idleClosed;
      const pick = list[(Math.random() * list.length) | 0];
      if (pick) act = { ...pick, t0: now, sgn: Math.random() < 0.5 ? -1 : 1 };
    }
    updateEat(now);
    const want = eat.phase === "open" ? 1 : 0;
    eat.k += (want - eat.k) * (1 - Math.exp(-dt * (want ? 9 : 16)));
    if (eat.k > 0.002) m = mix(m, EAT_OPEN, eat.k);
    if (eat.phase === "chomp") {
      const c = clamp01((now - eat.t0) / EAT.chomp);
      m.low += 5 * Math.sin(Math.PI * c) * Math.sin(Math.PI * 2 * c);
      m.lx += 2 * Math.sin(Math.PI * c);
      m.rx -= 2 * Math.sin(Math.PI * c);
    }
    // imlece doğru hafif kayma; imleç uzun süre durursa ortaya döner
    const still = now - mouse.t > FOLLOW.idle;
    const tx = still || !mouse.on ? 0 : mouse.dx;
    const ty = still || !mouse.on ? 0 : mouse.dy;
    const fk = 1 - Math.exp(-dt * FOLLOW.ease);
    look.x += (tx - look.x) * fk;
    look.y += (ty - look.y) * fk;
    m.lx += look.x;
    m.rx += look.x;
    m.ly += look.y;
    m.ry += look.y;
    drawMouth(m);
    if (inView) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const kick = () => {
    if (!raf && inView) raf = requestAnimationFrame(tick);
  };

  // gülme miktarı scroll'a bağlı: yeşil çerçevenin merkezi ekranın %95'inden (0) %45'ine (1)
  const check = () => {
    lastScroll = performance.now();
    const r = green.getBoundingClientRect();
    const c = r.top + r.height / 2;
    const gl = clamp01((innerHeight * 0.95 - c) / (innerHeight * 0.5));
    if (Math.abs(gl - goal) < 0.001) return;
    if (gl >= 0.5 !== goal >= 0.5) {
      act = null;
      nextAct = performance.now() + idleGap();
    }
    goal = gl;
    kick();
  };
  addEventListener("scroll", check, { passive: true });
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) {
      check();
      kick();
    }
  });
  io.observe(yellow.parentElement!);

  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", onMove);
    removeEventListener("scroll", check);
    ysvg.remove();
    msvg.remove();
  };
}

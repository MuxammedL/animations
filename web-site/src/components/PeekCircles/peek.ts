// Peek Circles mantığı (referans: chande-circles.js; damla bu projeye özgü sade bir uygulama).
// • Damla imleci izler (lerp) ve arkasında küçülüp solan bir kuyruk bırakır.
// • Bir dairenin çekirdeğine yaklaşınca damla çekirdek boyuna yakın şişer.
// • Damlanın altında başka bir görsel açılır: damlanın içi DÜZ görsel, kenar şeridi küçülen
//   mozaik hücrelerine ayrılır ve dışa doğru çekirdek rengine karışır (kenar düzensiz).
// • Damla çekirdeğin ortasına girince çizgili halka yavaşça döner, çıkınca yavaşça durur.

export const PEEK = {
  size: 18, // damla yarıçapı (px)
  grow: 1.6, // çekirdek merkezine < grow × r ise şiş
  swell: 1.12, // şişkin yarıçap = swell × çekirdek r
  reveal: 1.05, // görsel açılan alan = reveal × damla r
  cells: 18, // çekirdek genişliğinde hücre sayısı
  gap: 0.12,
  edge: 2.2, // kenar şeridi = edge × hücre
  spin: 14, // derece / sn
  spinIn: 0.55,
  follow: 0.22,
  trail: 6,
};

type Circle = {
  c: HTMLElement;
  core: HTMLImageElement;
  peek: HTMLImageElement;
  tex: HTMLElement;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tint: string | null;
  rot: number;
  vel: number;
  drawn: boolean;
};

export function mountPeek(section: HTMLElement, blob: HTMLElement) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const jit = Array.from({ length: 997 }, () => Math.random() - 0.5); // hücre bazında sabit düzensizlik
  const circles: Circle[] = [...section.querySelectorAll<HTMLElement>(".peek-circles__circle")].map((c) => {
    const cv = c.querySelector<HTMLCanvasElement>("canvas")!;
    return { c, core: c.querySelector<HTMLImageElement>(".peek-circles__core")!, peek: c.querySelector<HTMLImageElement>(".peek-circles__peek")!, tex: c.querySelector<HTMLElement>(".peek-circles__tex")!, cv, ctx: cv.getContext("2d")!, tint: c.dataset.tint || null, rot: 0, vel: 0, drawn: false };
  });
  const parts = [...blob.children] as HTMLElement[]; // 0 = baş, diğerleri kuyruk

  const paint = (o: Circle, bx: number, by: number, R: number) => {
    const W = o.cv.clientWidth;
    if (!W) return;
    if (o.cv.width !== Math.round(W * dpr)) o.cv.width = o.cv.height = Math.round(W * dpr);
    const ctx = o.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    o.drawn = false;
    const img = o.peek;
    if (R < 1 || !img.complete || !img.naturalWidth) return;
    const D = o.core.offsetWidth; // çekirdek çapı
    const co = (W - D) / 2;
    const c = D / PEEK.cells;
    const nn = Math.ceil(W / c);
    const band = c * PEEK.edge;
    const inner = R - band;
    const sc = Math.max(D / img.naturalWidth, D / img.naturalHeight);
    const ox = co + (D - img.naturalWidth * sc) / 2;
    const oy = co + (D - img.naturalHeight * sc) / 2;
    const disc = (r: number) => {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
    };
    // katman 1: dış halkanın damla altındaki kısmı çekirdek rengine döner
    if (o.tint) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = `rgb(${o.tint})`;
      disc(R);
      ctx.fill();
      ctx.restore();
      o.drawn = true;
    }
    // katman 2: görsel, sadece çekirdek içinde
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, W / 2, D / 2, 0, Math.PI * 2);
    ctx.clip();
    if (inner > 0) {
      ctx.save();
      disc(inner);
      ctx.clip();
      ctx.drawImage(img, ox, oy, img.naturalWidth * sc, img.naturalHeight * sc);
      ctx.restore();
    }
    for (let j = 0; j < nn; j++)
      for (let i = 0; i < nn; i++) {
        const x = (i + 0.5) * c;
        const y = (j + 0.5) * c;
        const d = Math.hypot(x - bx, y - by);
        const e = (R + jit[(j * 97 + i) % jit.length] * c * 0.9 - d) / band;
        if (e <= 0 || d + c * 0.71 < inner) continue;
        const k = Math.min(1, e);
        const sz = c * (1 - PEEK.gap) * (0.35 + 0.65 * k);
        const dx = x - sz / 2;
        const dy = y - sz / 2;
        ctx.drawImage(img, (dx - ox) / sc, (dy - oy) / sc, sz / sc, sz / sc, dx, dy, sz, sz);
        if (o.tint && k < 1) {
          ctx.fillStyle = `rgba(${o.tint},${((1 - k) * 0.95).toFixed(3)})`;
          ctx.fillRect(dx, dy, sz, sz);
        }
      }
    ctx.restore();
    o.drawn = true;
  };

  // damla durumu
  const ptr = { x: -1e4, y: -1e4, in: false };
  const pts = parts.map(() => ({ x: 0, y: 0 }));
  const B = { size: PEEK.size, presence: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const first = !ptr.in && B.presence < 0.01;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.in = true;
    if (first) pts.forEach((p) => Object.assign(p, { x: ptr.x, y: ptr.y }));
    kick();
  };
  const onLeave = () => (ptr.in = false);
  section.addEventListener("pointermove", onMove);
  section.addEventListener("pointerleave", onLeave);

  let raf = 0;
  let last = 0;
  let inView = false;
  const tick = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    const f = 1 - Math.pow(1 - PEEK.follow, dt * 60);
    // baş imlece, her kuyruk parçası öndekine yaklaşır
    pts.forEach((p, i) => {
      const t = i === 0 ? ptr : pts[i - 1];
      const k = i === 0 ? f : 1 - Math.pow(1 - 0.35, dt * 60);
      p.x += (t.x - p.x) * k;
      p.y += (t.y - p.y) * k;
    });
    B.presence += ((ptr.in ? 1 : 0) - B.presence) * (1 - Math.exp(-dt * 8));
    // yakın çekirdek varsa şiş
    let target = PEEK.size;
    const head = pts[0];
    for (const o of circles) {
      const k = o.core.getBoundingClientRect();
      const kr = k.width / 2;
      const d = Math.hypot(ptr.x - (k.left + kr), ptr.y - (k.top + kr));
      if (d < kr * PEEK.grow) target = Math.max(target, kr * PEEK.swell);
      const inside = B.presence > 0.3 && Math.hypot(head.x - (k.left + kr), head.y - (k.top + kr)) < kr * PEEK.spinIn;
      o.vel += ((inside ? PEEK.spin : 0) - o.vel) * (1 - Math.exp(-dt * 2.5));
      if (Math.abs(o.vel) < 0.01 && !inside) o.vel = 0;
      if (o.vel) {
        o.rot = (o.rot + o.vel * dt) % 360;
        o.tex.style.transform = `rotate(${o.rot.toFixed(3)}deg)`;
      }
    }
    B.size += (target - B.size) * (1 - Math.exp(-dt * 7));
    const R = B.size * B.presence * PEEK.reveal;
    // damla DOM'u (bölüme göre)
    const sr = section.getBoundingClientRect();
    parts.forEach((el, i) => {
      const r = i === 0 ? B.size : B.size * (0.75 - (i / parts.length) * 0.5);
      el.style.transform = `translate(${(pts[i].x - sr.left - r).toFixed(1)}px, ${(pts[i].y - sr.top - r).toFixed(1)}px)`;
      el.style.width = el.style.height = `${(2 * r).toFixed(1)}px`;
    });
    blob.style.opacity = B.presence.toFixed(3);
    for (const o of circles) {
      const p = o.cv.getBoundingClientRect();
      const over = R >= 1 && Math.hypot(head.x - (p.left + p.width / 2), head.y - (p.top + p.height / 2)) < R + p.width / 2;
      if (over) paint(o, head.x - p.left, head.y - p.top, R);
      else if (o.drawn) paint(o, 0, 0, 0);
    }
    const busy = ptr.in || B.presence > 0.005 || circles.some((o) => o.vel || o.drawn);
    if (inView && busy) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const kick = () => {
    if (!raf && inView) raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    kick();
  });
  io.observe(section);

  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    section.removeEventListener("pointermove", onMove);
    section.removeEventListener("pointerleave", onLeave);
  };
}

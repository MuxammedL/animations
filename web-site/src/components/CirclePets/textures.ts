// Prosedural yukarıdan-bakış canlı dokuları (2D canvas). Hepsinde baş görselin ÜSTÜNDE,
// gövde yatay ortada. Fotoğraf yerine çizim: istemci varlığı kullanılmaz.

const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** Koi: 532 × 1024 — beyaz gövde, turuncu lekeler, yarı saydam yüzgeçler ve uzun kuyruk. */
export function koiCanvas() {
  const [c, g] = mk(532, 1024);
  const cx = 266;
  // kuyruk ve yüzgeçler (yarı saydam, çizgili)
  g.save();
  g.globalAlpha = 0.55;
  g.fillStyle = "#fff6ec";
  g.beginPath();
  g.moveTo(cx, 640);
  g.bezierCurveTo(cx - 40, 760, cx - 190, 900, cx - 120, 1015);
  g.bezierCurveTo(cx - 40, 960, cx - 10, 900, cx, 860);
  g.bezierCurveTo(cx + 10, 900, cx + 40, 960, cx + 120, 1015);
  g.bezierCurveTo(cx + 190, 900, cx + 40, 760, cx, 640);
  g.fill();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * 60, 300);
    g.bezierCurveTo(cx + s * 230, 300, cx + s * 250, 420, cx + s * 200, 470);
    g.bezierCurveTo(cx + s * 140, 430, cx + s * 90, 380, cx + s * 55, 360);
    g.fill();
  }
  g.restore();
  g.strokeStyle = "rgba(255,170,110,0.35)";
  g.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    g.beginPath();
    g.moveTo(cx, 700);
    g.quadraticCurveTo(cx + i * 12, 850, cx + i * 20, 990);
    g.stroke();
  }
  // gövde
  const body = new Path2D();
  body.moveTo(cx, 70);
  body.bezierCurveTo(cx + 85, 80, cx + 110, 260, cx + 95, 420);
  body.bezierCurveTo(cx + 80, 560, cx + 30, 650, cx, 700);
  body.bezierCurveTo(cx - 30, 650, cx - 80, 560, cx - 95, 420);
  body.bezierCurveTo(cx - 110, 260, cx - 85, 80, cx, 70);
  g.fillStyle = "#fbf7f0";
  g.fill(body);
  g.save();
  g.clip(body);
  // turuncu lekeler
  g.fillStyle = "#f26a1b";
  for (const [x, y, rx, ry, r] of [
    [cx - 10, 150, 70, 55, 0.2],
    [cx + 35, 330, 60, 95, -0.3],
    [cx - 50, 470, 55, 70, 0.4],
    [cx + 20, 600, 35, 50, 0],
  ] as const) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, r, 0, Math.PI * 2);
    g.fill();
  }
  // pullar
  g.strokeStyle = "rgba(120,40,0,0.12)";
  g.lineWidth = 2;
  for (let y = 200; y < 680; y += 22)
    for (let x = cx - 100; x < cx + 100; x += 26) {
      g.beginPath();
      g.arc(x + ((y / 22) % 2) * 13, y, 13, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
    }
  // sırt gölgesi
  const sh = g.createLinearGradient(cx - 100, 0, cx + 100, 0);
  sh.addColorStop(0, "rgba(0,0,0,0.18)");
  sh.addColorStop(0.5, "rgba(0,0,0,0)");
  sh.addColorStop(1, "rgba(0,0,0,0.18)");
  g.fillStyle = sh;
  g.fillRect(0, 0, 532, 1024);
  g.restore();
  // gözler
  g.fillStyle = "#111";
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(cx + s * 38, 128, 7, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

/** Kelebek: 1024 × 764 — turuncu kanatlar, siyah damarlar ve kenarda beyaz noktalar. */
export function butterflyCanvas() {
  const [c, g] = mk(1024, 764);
  const cx = 512;
  for (const s of [-1, 1]) {
    const fore = new Path2D();
    fore.moveTo(cx + s * 12, 260);
    fore.bezierCurveTo(cx + s * 150, 80, cx + s * 420, 20, cx + s * 495, 110);
    fore.bezierCurveTo(cx + s * 470, 260, cx + s * 330, 380, cx + s * 14, 380);
    const hind = new Path2D();
    hind.moveTo(cx + s * 14, 370);
    hind.bezierCurveTo(cx + s * 300, 360, cx + s * 420, 520, cx + s * 330, 640);
    hind.bezierCurveTo(cx + s * 240, 740, cx + s * 80, 690, cx + s * 10, 500);
    for (const p of [hind, fore]) {
      g.fillStyle = "#f08a1c";
      g.fill(p);
      g.save();
      g.clip(p);
      const gr = g.createRadialGradient(cx, 380, 40, cx, 380, 520);
      gr.addColorStop(0, "rgba(160,50,0,0.45)");
      gr.addColorStop(1, "rgba(255,200,90,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 1024, 764);
      // damarlar
      g.strokeStyle = "#1b120c";
      g.lineWidth = 7;
      for (let i = 0; i < 7; i++) {
        const a = -1.1 + i * 0.42;
        g.beginPath();
        g.moveTo(cx, 380);
        g.quadraticCurveTo(cx + s * Math.cos(a) * 200, 380 + Math.sin(a) * 160, cx + s * Math.cos(a) * 560, 380 + Math.sin(a) * 420);
        g.stroke();
      }
      g.restore();
      g.lineWidth = 26;
      g.strokeStyle = "#1b120c";
      g.stroke(p);
    }
    // kenar noktaları
    g.fillStyle = "#fff";
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      g.beginPath();
      g.arc(cx + s * (300 + 180 * t), 70 + 130 * t * t + 20, 8, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(cx + s * (120 + 210 * Math.sin(t * 2)), 620 + 30 * Math.cos(t * 3), 7, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

/** Kurbağa: 'sit' 838 × 1000 (bacaklar katlı) veya 'jump' 906 × 1800 (bacaklar uzanmış). */
export function frogCanvas(kind: "sit" | "jump") {
  const jump = kind === "jump";
  const [c, g] = mk(jump ? 906 : 838, jump ? 1800 : 1000);
  const cx = c.width / 2;
  const top = jump ? 160 : 120; // baş
  const green = "#4f8a2b";
  const dark = "#2f5a17";
  const leg = (pts: [number, number][], w: number) => {
    g.strokeStyle = green;
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(...pts[0]);
    for (const p of pts.slice(1)) g.lineTo(...p);
    g.stroke();
    const [fx, fy] = pts[pts.length - 1];
    g.fillStyle = dark;
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      g.arc(fx + k * w * 0.5, fy + (jump ? w * 0.4 : 0), w * 0.28, 0, Math.PI * 2);
      g.fill();
    }
  };
  for (const s of [-1, 1]) {
    if (jump) {
      leg([[cx + s * 120, top + 420], [cx + s * 260, top + 200], [cx + s * 300, top + 40]], 46); // ön
      leg([[cx + s * 140, top + 640], [cx + s * 230, top + 1000], [cx + s * 280, top + 1450], [cx + s * 330, top + 1600]], 70); // arka
    } else {
      leg([[cx + s * 140, top + 360], [cx + s * 280, top + 330], [cx + s * 330, top + 210]], 46);
      leg([[cx + s * 160, top + 600], [cx + s * 380, top + 560], [cx + s * 360, top + 760], [cx + s * 230, top + 820]], 70);
    }
  }
  // gövde
  const body = new Path2D();
  body.ellipse(cx, top + 380, 230, 330, 0, 0, Math.PI * 2);
  g.fillStyle = green;
  g.fill(body);
  g.save();
  g.clip(body);
  g.fillStyle = dark;
  for (const [x, y, r] of [[-90, 300, 40], [70, 420, 55], [-40, 560, 45], [110, 250, 30], [0, 450, 25]] as const) {
    g.beginPath();
    g.arc(cx + x, top + y, r, 0, Math.PI * 2);
    g.fill();
  }
  const hl = g.createLinearGradient(cx - 230, 0, cx + 230, 0);
  hl.addColorStop(0, "rgba(0,0,0,0.25)");
  hl.addColorStop(0.45, "rgba(255,255,255,0.12)");
  hl.addColorStop(1, "rgba(0,0,0,0.25)");
  g.fillStyle = hl;
  g.fillRect(0, 0, c.width, c.height);
  g.restore();
  // gözler (iki kurbağada aynı yerde: görsel değişirken baş zıplamaz)
  for (const s of [-1, 1]) {
    g.fillStyle = "#d8e86a";
    g.beginPath();
    g.arc(cx + s * 120, top + 110, 52, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#111";
    g.beginPath();
    g.ellipse(cx + s * 120, top + 110, 30, 16, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

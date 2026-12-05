// Mosaic Field renderer (referans: chande-field.js). Tek <canvas>, ham WebGL1, tek üçgen.
// Sadece ekranda iken çizer; hover hedefini her karede yumuşakça takip eder; intro = tuğlalar
// sırayla belirir.
import { FIELD_FRAG, FIELD_VERT } from "./fieldShader";

export const FIELD_CONFIG = {
  colors: ["#000000", "#0f6b2a", "#5cf11e", "#e9ffd1"],
  columns: 7, // sütun sayısı
  lineOffset: 0.06, // sütunlar arası gecikme
  lineOrder: 0, // 0 merkezden dışa
  softness: 0.82,
  tiles: 40, // yatay tuğla sayısı
  gap: 0.01,
  corners: 0.24,
  bevel: 0.32,
  studs: 0.56,
  contrast: 1.06,
  saturation: 1.08,
  vignette: 0.18,
  grain: 0.04,
  grainSize: 1.4,
  loop: 6, // sn: bir tur
  maxDpr: 1.25,
  hoverEase: 0.18,
  gapColor: "#f4f3eb", // tuğlalar açılınca görünen düz zemin
};

type Hover = { mode: "push" | "ripple" | "scatter"; radius: number; shrink: number; push: number; warp: number; glow: number; ripple?: number };
export const HOVER_PRESETS: Record<string, Hover & { label: string }> = {
  lens: { label: "Lens", mode: "push", radius: 6, shrink: 0.45, push: 0.9, warp: 1.6, glow: 0.25 },
  scatter: { label: "Scatter", mode: "push", radius: 8, shrink: 0.8, push: 1, warp: 0, glow: 0 },
  magnet: { label: "Magnet", mode: "push", radius: 6, shrink: 0.3, push: -1, warp: -1.2, glow: 0.35 },
  drift: { label: "Drift", mode: "scatter", radius: 7, shrink: 0, push: 1, warp: 0.4, glow: 0.1 },
  ripple: { label: "Ripple", mode: "ripple", radius: 10, shrink: 0.6, push: 0.5, warp: 0.6, glow: 0.2, ripple: 1 },
};

const UNIFORMS = [
  "uResolution", "uPhase", "uLineCount", "uLineOffset", "uLineOrder", "uSoftness", "uMosaicOn", "uMosaicDetail", "uMosaicGap",
  "uMosaicCorners", "uMosaicBevel", "uMosaicStuds", "uContrast", "uSaturation", "uVignette", "uGrainAmount", "uGrainSize", "uFlip",
  "uMouse", "uHover", "uHoverRadius", "uHoverShrink", "uHoverPush", "uHoverWarp", "uHoverGlow", "uHoverGap", "uHoverFlat",
  "uHoverMode", "uHoverTime", "uPad", "uIntro",
] as const;

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function createField(canvas: HTMLCanvasElement, getPreset: () => string) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  const deriv = !!gl.getExtension("OES_standard_derivatives");
  const prelude = deriv ? "#extension GL_OES_standard_derivatives : enable\n#define RAMP_AA(v) fwidth(v)\n" : "#define RAMP_AA(v) 0.004\n";
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, FIELD_VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, prelude + FIELD_FRAG));
  gl.bindAttribLocation(prog, 0, "aPosition");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "link");
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(prog);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  const C = FIELD_CONFIG;
  C.colors.forEach((c, i) => gl.uniform3fv(gl.getUniformLocation(prog, `uColors[${i}]`), rgb(c)));
  gl.uniform1f(u.uLineCount, C.columns);
  gl.uniform1f(u.uLineOffset, C.lineOffset);
  gl.uniform1f(u.uLineOrder, C.lineOrder);
  gl.uniform1f(u.uSoftness, C.softness);
  gl.uniform1f(u.uMosaicOn, 1);
  gl.uniform1f(u.uMosaicDetail, C.tiles);
  gl.uniform1f(u.uMosaicGap, C.gap);
  gl.uniform1f(u.uMosaicCorners, C.corners);
  gl.uniform1f(u.uMosaicBevel, C.bevel);
  gl.uniform1f(u.uMosaicStuds, C.studs);
  gl.uniform1f(u.uContrast, C.contrast);
  gl.uniform1f(u.uSaturation, C.saturation);
  gl.uniform1f(u.uVignette, C.vignette);
  gl.uniform1f(u.uGrainAmount, C.grain);
  gl.uniform1f(u.uFlip, 0);
  gl.uniform2f(u.uPad, 0, 0);
  gl.uniform1f(u.uHoverFlat, 1);
  gl.uniform3fv(u.uHoverGap, rgb(C.gapColor));

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let phase = 0;
  let lastT = 0;
  let raf = 0;
  let visible = false;
  const intro = { v: 1, t0: 0, dur: 0 };
  const target = { x: -9, y: -9, on: 0 };
  const m = { x: -9, y: -9, on: 0 };

  const draw = (now: number) => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, C.maxDpr, Math.sqrt(3.2e6 / Math.max(1, rect.width * rect.height)));
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const p = HOVER_PRESETS[getPreset()] || HOVER_PRESETS.lens;
    gl.uniform2f(u.uResolution, w, h);
    gl.uniform1f(u.uPhase, phase);
    gl.uniform1f(u.uGrainSize, C.grainSize * dpr);
    gl.uniform1f(u.uIntro, intro.v);
    gl.uniform2f(u.uMouse, m.x, m.y);
    gl.uniform1f(u.uHover, m.on);
    gl.uniform1f(u.uHoverRadius, p.radius);
    gl.uniform1f(u.uHoverShrink, p.shrink);
    gl.uniform1f(u.uHoverPush, p.push);
    gl.uniform1f(u.uHoverWarp, p.warp);
    gl.uniform1f(u.uHoverGlow, p.glow);
    gl.uniform1f(u.uHoverMode, p.mode === "ripple" ? 1 : p.mode === "scatter" ? 2 : 0);
    gl.uniform1f(u.uHoverTime, ((now / 1000) * (p.ripple ?? 1)) % 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const loop = (now: number) => {
    raf = 0;
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
    const frameScale = lastT ? Math.min(4, (now - lastT) / (1000 / 30)) : 1;
    lastT = now;
    phase = (phase + dt / C.loop) % 1;
    if (intro.dur) {
      intro.v = Math.min(1, (now - intro.t0) / intro.dur);
      if (intro.v >= 1) intro.dur = 0;
    }
    // hover: hedefi kare hızından bağımsız yumuşak takip
    const k = 1 - Math.pow(1 - C.hoverEase, frameScale);
    const kp = 1 - Math.pow(1 - Math.min(C.hoverEase * 1.6, 0.999), frameScale);
    if (m.on < 0.003 && target.on) Object.assign(m, { x: target.x, y: target.y });
    m.x += (target.x - m.x) * kp;
    m.y += (target.y - m.y) * kp;
    m.on += (target.on - m.on) * k;
    draw(now);
    if (visible && !reduced) raf = requestAnimationFrame(loop);
    else lastT = 0;
  };
  const kick = () => {
    if (!raf && visible) raf = requestAnimationFrame(loop);
  };

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    target.x = (e.clientX - r.left) / r.width;
    target.y = 1 - (e.clientY - r.top) / r.height; // shader y'si alttan başlar
    target.on = 1;
    kick();
  };
  const onLeave = () => {
    target.on = 0;
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    kick();
  });
  io.observe(canvas);

  return {
    playIntro(ms = 1400) {
      Object.assign(intro, { v: 0, t0: performance.now(), dur: ms });
      kick();
    },
    destroy() {
      io.disconnect();
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog); // loseContext yok: StrictMode ikinci mount aynı canvas bağlamını kullanır
    },
  };
}

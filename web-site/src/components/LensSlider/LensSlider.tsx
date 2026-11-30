/*
 * Lens Slider
 * Scroll ile ilerleyen, mercek hissi veren görsel slider.
 * GSAP + ScrollTrigger (scroll), Lenis (yumuşak kaydırma), saf WebGL (efekt).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect, useRef } from "react";
import "./LensSlider.css";
import { fragmentSource, vertexSource } from "./shaders";

gsap.registerPlugin(ScrollTrigger);

type Slide = {
  title: string;
  meta: string;
  image: string;
  hues: [number, number];
};

// Kendi görsellerini kullanmak için `image` adreslerini değiştir.
const slides: Slide[] = [
  { title: "Kıyı", meta: "Sabah ışığı · f/1.8", image: "https://picsum.photos/id/1015/1600/1067", hues: [200, 32] },
  { title: "Orman", meta: "Sis · f/2.0", image: "https://picsum.photos/id/1018/1600/1067", hues: [140, 70] },
  { title: "Zirve", meta: "Açık hava · f/4.0", image: "https://picsum.photos/id/1036/1600/1067", hues: [215, 265] },
  { title: "Vadi", meta: "Gün batımı · f/2.8", image: "https://picsum.photos/id/1043/1600/1067", hues: [18, 330] },
  { title: "Göl", meta: "Durgun su · f/5.6", image: "https://picsum.photos/id/1039/1600/1067", hues: [175, 230] },
  { title: "Yol", meta: "Uzun pozlama · f/8.0", image: "https://picsum.photos/id/1016/1600/1067", hues: [40, 8] },
];

const config = {
  screensPerSlide: 1.2, // bir geçiş için kaç ekran boyu scroll gerekir
  holdZone: 0.15, // geçişin başında ve sonunda görselin sabit kaldığı pay
  baseDistortion: 0.08,
  velocityDistortion: 0.22,
  focalRange: [24, 135] as const,
};

type Source = HTMLImageElement | HTMLCanvasElement;

// Görsel yüklenemezse (internet yok vb.) yerine çizilen yedek görsel
function paintFallback([first, second]: [number, number], index: number) {
  const art = document.createElement("canvas");
  art.width = 1600;
  art.height = 1067;
  const ctx = art.getContext("2d")!;

  const sky = ctx.createLinearGradient(0, 0, 0, art.height);
  sky.addColorStop(0, `hsl(${first} 55% 22%)`);
  sky.addColorStop(1, `hsl(${second} 70% 62%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, art.width, art.height);

  ctx.fillStyle = `hsl(${second} 90% 82%)`;
  ctx.beginPath();
  ctx.arc(420 + index * 150, 330, 110, 0, Math.PI * 2);
  ctx.fill();

  for (let layer = 0; layer < 4; layer++) {
    ctx.fillStyle = `hsl(${first} 40% ${34 - layer * 8}%)`;
    ctx.beginPath();
    ctx.moveTo(0, art.height);

    for (let x = 0; x <= art.width; x += 20) {
      const wave = Math.sin(x * 0.004 * (layer + 1) + index * 2 + layer) * 70;
      const ripple = Math.sin(x * 0.017 + layer * 3) * 18;
      ctx.lineTo(x, 620 + layer * 105 + wave + ripple);
    }

    ctx.lineTo(art.width, art.height);
    ctx.fill();
  }

  return art;
}

function loadImage(slide: Slide, index: number) {
  return new Promise<Source>((resolve) => {
    const image = new Image();
    const paintInstead = () => resolve(paintFallback(slide.hues, index));
    const timeout = setTimeout(paintInstead, 8000);

    image.crossOrigin = "anonymous";
    image.onload = () => {
      clearTimeout(timeout);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timeout);
      paintInstead();
    };
    image.src = slide.image;
  });
}

export default function LensSlider() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const metaRef = useRef<HTMLParagraphElement>(null);
  const nowRef = useRef<HTMLElement>(null);
  const totalRef = useRef<HTMLSpanElement>(null);
  const focalRef = useRef<HTMLElement>(null);
  const fillRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const ticksRef = useRef<SVGGElement>(null);
  const spaceRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ui = {
      title: titleRef.current!,
      meta: metaRef.current!,
      now: nowRef.current!,
      total: totalRef.current!,
      focal: focalRef.current!,
      fill: fillRef.current!,
      hint: hintRef.current!,
      ticks: ticksRef.current!,
      space: spaceRef.current!,
    };

    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) {
      noticeRef.current!.hidden = false;
      return;
    }

    let cancelled = false;
    let cleanup = () => {};

    function createShader(type: number, source: string) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);

      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        throw new Error(gl!.getShaderInfoLog(shader) ?? "shader error");
      }

      return shader;
    }

    function createProgram() {
      const program = gl!.createProgram()!;
      gl!.attachShader(program, createShader(gl!.VERTEX_SHADER, vertexSource));
      gl!.attachShader(program, createShader(gl!.FRAGMENT_SHADER, fragmentSource));
      gl!.linkProgram(program);

      if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) {
        throw new Error(gl!.getProgramInfoLog(program) ?? "link error");
      }

      return program;
    }

    function createTexture(source: Source) {
      const texture = gl!.createTexture()!;
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source);

      return { texture, aspect: source.width / source.height };
    }

    function drawRingTicks() {
      const namespace = "http://www.w3.org/2000/svg";
      ui.ticks.replaceChildren();

      for (let i = 0; i < 72; i++) {
        const line = document.createElementNS(namespace, "line");
        line.setAttribute("x1", "200");
        line.setAttribute("x2", "200");
        line.setAttribute("y1", "22");
        line.setAttribute("y2", i % 6 === 0 ? "38" : "29");
        line.setAttribute("transform", `rotate(${i * 5} 200 200)`);
        ui.ticks.appendChild(line);
      }
    }

    function showCaption(index: number) {
      const slide = slides[index];

      ui.now.textContent = String(index + 1).padStart(2, "0");
      ui.meta.textContent = slide.meta;
      ui.title.setAttribute("aria-label", slide.title);
      ui.title.replaceChildren(
        ...[...slide.title].map((letter) => {
          const span = document.createElement("span");
          span.textContent = letter;
          span.setAttribute("aria-hidden", "true");
          return span;
        }),
      );

      gsap.fromTo(
        ui.title.children,
        { yPercent: 110 },
        { yPercent: 0, duration: 0.7, ease: "power3.out", stagger: 0.035, overwrite: true },
      );
      gsap.fromTo(
        ui.meta,
        { opacity: 0 },
        { opacity: 0.75, duration: 0.6, delay: 0.2, overwrite: true },
      );
    }

    async function init() {
      const sources = await Promise.all(slides.map(loadImage));
      if (cancelled) return;

      const program = createProgram();
      gl!.useProgram(program);

      // Tüm ekranı kaplayan tek üçgen
      const buffer = gl!.createBuffer();
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl!.STATIC_DRAW);

      const position = gl!.getAttribLocation(program, "aPosition");
      gl!.enableVertexAttribArray(position);
      gl!.vertexAttribPointer(position, 2, gl!.FLOAT, false, 0, 0);

      const uniform = Object.fromEntries(
        ["uFrom", "uTo", "uCoverFrom", "uCoverTo", "uResolution", "uMix", "uDistortion", "uEnergy"].map(
          (name) => [name, gl!.getUniformLocation(program, name)],
        ),
      ) as Record<string, WebGLUniformLocation | null>;
      gl!.uniform1i(uniform.uFrom, 0);
      gl!.uniform1i(uniform.uTo, 1);

      const textures = sources.map(createTexture);

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      let lenis: Lenis | undefined;
      let lenisTick: ((time: number) => void) | undefined;

      if (!reducedMotion) {
        lenis = new Lenis();
        lenis.on("scroll", ScrollTrigger.update);
        lenisTick = (time) => lenis!.raf(time * 1000);
        gsap.ticker.add(lenisTick);
        gsap.ticker.lagSmoothing(0);
      }

      const steps = slides.length - 1;
      ui.space.style.height = `${(steps * config.screensPerSlide + 1) * 100}vh`;
      ui.total.textContent = String(slides.length).padStart(2, "0");

      drawRingTicks();

      const state = { progress: 0, shown: 0, energy: 0, active: -1 };

      const scrollTrigger = ScrollTrigger.create({
        trigger: ui.space,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          state.progress = self.progress;

          if (!reducedMotion) {
            const speed = Math.min(Math.abs(self.getVelocity()) / 3000, 1);
            state.energy = Math.max(state.energy, speed);
          }
        },
        onRefresh: (self) => {
          state.progress = self.progress;
        },
      });

      function resize() {
        const ratio = Math.min(window.devicePixelRatio, 1.25);
        canvas.width = Math.round(canvas.clientWidth * ratio);
        canvas.height = Math.round(canvas.clientHeight * ratio);
        gl!.viewport(0, 0, canvas.width, canvas.height);
        gl!.uniform2f(uniform.uResolution, canvas.width, canvas.height);
      }

      // CSS'teki `object-fit: cover` davranışının UV karşılığı
      function cover(imageAspect: number): [number, number] {
        const screenAspect = canvas.width / canvas.height;
        return screenAspect > imageAspect
          ? [1, imageAspect / screenAspect]
          : [screenAspect / imageAspect, 1];
      }

      function bindSlide(unit: number, slot: number, location: WebGLUniformLocation | null) {
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.bindTexture(gl!.TEXTURE_2D, textures[slot].texture);
        const [x, y] = cover(textures[slot].aspect);
        gl!.uniform2f(location, x, y);
      }

      let lastKey = "";

      const render = (_time: number, deltaTime: number) => {
        // Lenis kapalıyken (hareketi azalt ayarı) ilerlemeyi kendimiz yumuşatırız
        if (reducedMotion) {
          const gap = state.progress - state.shown;
          state.shown =
            Math.abs(gap) < 0.0002
              ? state.progress
              : state.shown + gap * (1 - Math.exp(-deltaTime / 110));
        } else {
          state.shown = state.progress;
        }

        const pos = state.shown * steps;
        const from = Math.min(Math.floor(pos), steps - 1);
        const local = pos - from;
        const mix = gsap.utils.clamp(0, 1, (local - config.holdZone) / (1 - config.holdZone * 2));
        const eased = mix * mix * (3 - 2 * mix);

        state.energy *= 0.92;
        if (state.energy < 0.002) state.energy = 0;

        const key = `${state.shown}|${state.energy}|${canvas.width}x${canvas.height}`;
        if (key === lastKey) return;
        lastKey = key;

        bindSlide(0, from, uniform.uCoverFrom);
        bindSlide(1, from + 1, uniform.uCoverTo);
        gl!.uniform1f(uniform.uMix, eased);
        gl!.uniform1f(uniform.uEnergy, state.energy);
        gl!.uniform1f(
          uniform.uDistortion,
          config.baseDistortion + state.energy * config.velocityDistortion,
        );
        gl!.drawArrays(gl!.TRIANGLES, 0, 3);

        const active = eased > 0.5 ? from + 1 : from;

        if (active !== state.active) {
          state.active = active;
          showCaption(active);
        }

        const [wide, tele] = config.focalRange;
        ui.focal.textContent = String(Math.round(gsap.utils.interpolate(wide, tele, state.shown)));
        ui.fill.style.transform = `scaleX(${state.shown})`;
        ui.ticks.style.transform = `rotate(${state.shown * 360}deg)`;
        ui.hint.style.opacity = state.shown > 0.01 ? "0" : "1";
      };

      resize();
      window.addEventListener("resize", resize);

      // Her görseli bir kez çizerek GPU'ya yükle (ilk geçişte takılmayı önler)
      for (let i = 0; i < textures.length - 1; i++) {
        bindSlide(0, i, uniform.uCoverFrom);
        bindSlide(1, i + 1, uniform.uCoverTo);
        gl!.uniform1f(uniform.uMix, 0.5);
        gl!.uniform1f(uniform.uEnergy, 0);
        gl!.uniform1f(uniform.uDistortion, config.baseDistortion);
        gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      }
      gl!.finish();

      gsap.ticker.add(render);
      ScrollTrigger.refresh();

      cleanup = () => {
        window.removeEventListener("resize", resize);
        gsap.ticker.remove(render);
        if (lenisTick) gsap.ticker.remove(lenisTick);
        lenis?.destroy();
        scrollTrigger.kill();
        gsap.killTweensOf([ui.title.children, ui.meta]);
        textures.forEach(({ texture }) => gl!.deleteTexture(texture));
        gl!.deleteBuffer(buffer);
        gl!.deleteProgram(program);
      };
    }

    init();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div className="lens-slider">
      <main className="stage">
        <canvas ref={canvasRef} className="gl" aria-hidden="true" />

        <header className="hud hud-top">
          <span className="brand">APERTURE</span>
          <span className="counter">
            <b ref={nowRef} className="counter-now">01</b> /{" "}
            <span ref={totalRef} className="counter-total">06</span>
          </span>
        </header>

        <svg className="viewfinder" viewBox="0 0 400 400" aria-hidden="true">
          <circle className="ring-line" cx="200" cy="200" r="188" />
          <g ref={ticksRef} className="ring-ticks" />
          <path className="ring-cross" d="M200 184v32M184 200h32" />
        </svg>

        <div className="caption" aria-live="polite">
          <h1 ref={titleRef} className="title" />
          <p ref={metaRef} className="meta" />
        </div>

        <footer className="hud hud-bottom">
          <span className="focal">
            <b ref={focalRef} className="focal-value">24</b> mm
          </span>
          <span className="track">
            <i ref={fillRef} className="track-fill" />
          </span>
          <span ref={hintRef} className="hint">Kaydır ↓</span>
        </footer>

        <p ref={noticeRef} className="notice" hidden>
          Bu tarayıcıda WebGL kullanılamıyor.
        </p>
      </main>

      {/* Sayfanın kaydırılabilir yüksekliğini bu blok belirler */}
      <div ref={spaceRef} className="scroll-space" />
    </div>
  );
}

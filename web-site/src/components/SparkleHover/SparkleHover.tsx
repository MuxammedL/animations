/*
 * Sparkle Hover
 * Referans: chande-imgtiles.js. Görsel kare hücrelere bölünür; imlecin
 * etrafındaki hücreler küçülür, dışarı kayar ve kendi görsel parçasını taşır.
 * Aralarda arkadaki zemin rengi görünür. İmleç çıkınca hücreler yeniden birleşir.
 * Three.js (ShaderMaterial), shader: ./shaders.ts
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./SparkleHover.css";
import { fragmentShader, vertexShader } from "./shaders";

const IMAGE = "/photos/photo2.jpg";

type Mode = "push" | "ripple" | "scatter";

// Sitede kayıtlı ayarlar (chande-settings.js → "drift" ön ayarı)
const config = {
  cellSize: 18, // hücre boyutu (px); sitede kart ~19 hücre genişliğinde
  mode: "scatter" as Mode,
  radius: 7, // etki yarıçapı, hücre cinsinden
  shrink: 0, // imlece yakın hücre ne kadar küçülür (0..1)
  push: 1, // hücrelerin dışarı kayma miktarı
  glow: 0.1, // etki alanındaki hücreleri aydınlat
  corners: 0.24, // hareket eden hücrelerin köşe yuvarlaklığı
  ease: 0.15, // imleç takibi / açılıp kapanma (0..1, küçük = daha yumuşak)
  rippleSpeed: 3,
};

const MODES: Record<Mode, number> = { push: 0, ripple: 1, scatter: 2 };

// Kartın arkasındaki zemin rengi: arka planı opak olan en yakın üst öğe
function backgroundBehind(el: HTMLElement) {
  let parent = el.parentElement;
  while (parent) {
    const m = getComputedStyle(parent).backgroundColor.match(/[\d.]+/g);
    if (m && (m.length < 4 || +m[3] > 0.5)) {
      return new THREE.Color(+m[0] / 255, +m[1] / 255, +m[2] / 255);
    }
    parent = parent.parentElement;
  }
  return new THREE.Color("#f4f3eb");
}

export default function SparkleHover() {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const image = imageRef.current;
    if (!container || !image) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ alpha: true, premultipliedAlpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uImageSize: { value: new THREE.Vector2(1, 1) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uPad: { value: new THREE.Vector2() },
      uGrid: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uOn: { value: 0 },
      uRadius: { value: config.radius },
      uShrink: { value: config.shrink },
      uPush: { value: config.push },
      uGlow: { value: config.glow },
      uCorners: { value: config.corners },
      uMode: { value: MODES[config.mode] },
      uTime: { value: 0 },
      uGap: { value: backgroundBehind(container) },
    };

    const texture = new THREE.TextureLoader().load(image.src, () => {
      uniforms.uImageSize.value.set(texture.image.width, texture.image.height);
      container.classList.add("webgl");
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    uniforms.uTexture.value = texture;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
    scene.add(new THREE.Mesh(geometry, material));

    const mouse = uniforms.uMouse.value;
    const target = { x: 0.5, y: 0.5, on: 0 };

    function resize() {
      // CSS'in verdiği boyutu ölç (bir önceki seferde verilen boyutu kaldır)
      container!.style.width = "";
      container!.style.height = "";
      const cssWidth = container!.clientWidth;
      const cssHeight = container!.clientHeight;

      // Kartı tam sayıda sütun ve satıra oturt ki kenarda yarım hücre kalmasın
      const cellSize = Math.round(config.cellSize);
      const cols = Math.max(1, Math.floor(cssWidth / cellSize));
      const rows = Math.max(1, Math.round((cssHeight / cssWidth) * cols));
      const width = cols * cellSize;
      const height = rows * cellSize;
      container!.style.width = `${width}px`;
      container!.style.height = `${height}px`;

      // dışarı kayan hücreler için her yanda bir hücre + 2px pay
      const pad = cellSize + 2;
      renderer.setSize(width + pad * 2, height + pad * 2);
      renderer.domElement.style.left = `${-pad}px`;
      renderer.domElement.style.top = `${-pad}px`;

      uniforms.uRes.value.set(width, height);
      uniforms.uPad.value.set(pad / width, pad / height);
      uniforms.uGrid.value.set(cols, rows);
      uniforms.uGap.value = backgroundBehind(container!);
    }

    function updateMouse(event: PointerEvent) {
      const rect = container!.getBoundingClientRect();
      target.x = (event.clientX - rect.left) / rect.width;
      target.y = (event.clientY - rect.top) / rect.height;
    }

    const onEnter = (event: PointerEvent) => {
      updateMouse(event);
      // kapalıyken girildiyse imleç noktasından başla
      if (uniforms.uOn.value < 0.01) mouse.set(target.x, target.y);
      target.on = 1;
    };
    const onLeave = () => {
      target.on = 0;
    };

    container.addEventListener("pointerenter", onEnter);
    container.addEventListener("pointermove", updateMouse);
    container.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);
    resize();

    // Kare hızından bağımsız yumuşatma (30fps tabanlı, referanstaki gibi)
    let last = 0;
    renderer.setAnimationLoop((time) => {
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
      last = time;
      const scale = dt * 30;
      const ease = 1 - Math.pow(1 - Math.min(config.ease, 0.999), scale);
      const easeMouse = 1 - Math.pow(1 - Math.min(config.ease * 1.6, 0.999), scale);

      mouse.x += (target.x - mouse.x) * easeMouse;
      mouse.y += (target.y - mouse.y) * easeMouse;
      uniforms.uOn.value += (target.on - uniforms.uOn.value) * ease;
      uniforms.uTime.value = ((time / 1000) * config.rippleSpeed) % 1000;

      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointermove", updateMouse);
      container.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      container.classList.remove("webgl");
      container.style.width = "";
      container.style.height = "";
    };
  }, []);

  return (
    <section className="sparkle-hover">
      <div className="img" ref={containerRef}>
        <img ref={imageRef} src={IMAGE} alt="" />
      </div>
    </section>
  );
}

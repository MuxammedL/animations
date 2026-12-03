/*
 * Sparkle Hover
 * Görsel kare hücrelere bölünür; imlecin etrafındaki hücreler dışarı itilir ve
 * aralarında açılan çatlaklar 4 köşeli bir yıldız gibi görünür.
 * Three.js (ShaderMaterial), shader: ./shaders.ts
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./SparkleHover.css";
import { fragmentShader, vertexShader } from "./shaders";

const IMAGE = "/photos/photo2.jpg";

const config = {
  cellSize: 20, // hücre boyutu (px)
  radius: 0.28, // etki yarıçapı, görsel genişliğine oranla
  push: 0.65, // hücrelerin ne kadar itileceği, hücre cinsinden
  shrink: 0.1, // 0..1: imlece yakın hücreleri küçült
  mouseEase: 0.125,
  hoverEase: 0.1,
  gapColor: "#0f0f0f", // çatlaklardan görünen renk
};

export default function SparkleHover() {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const image = imageRef.current;
    if (!container || !image) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uImageSize: { value: new THREE.Vector2(1, 1) },
      uResolution: { value: new THREE.Vector2() },
      uMouse: { value: new THREE.Vector2() },
      uBleed: { value: 0 },
      uHover: { value: 0 },
      uCellSize: { value: 0 },
      uRadius: { value: 0 },
      uPush: { value: config.push },
      uShrink: { value: config.shrink },
      uGapColor: { value: new THREE.Color(config.gapColor) },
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
    const targetMouse = new THREE.Vector2();
    let isHovered = false;

    function resize() {
      // CSS'in verdiği boyutu ölç (bir önceki seferde verilen boyutu kaldır)
      container!.style.width = "";
      container!.style.height = "";
      const cssWidth = container!.clientWidth;
      const cssHeight = container!.clientHeight;

      // Tam piksel kare hücreler; kartı tam sayıda sütun ve satıra oturt ki
      // sağda ve altta yarım hücre kalmasın
      const cellSize = Math.round(config.cellSize);
      const cols = Math.max(1, Math.floor(cssWidth / cellSize)); // floor: max-width'i aşma
      const rows = Math.max(1, Math.round((cssHeight / cssWidth) * cols));
      const width = cols * cellSize;
      const height = rows * cellSize;
      container!.style.width = `${width}px`;
      container!.style.height = `${height}px`;

      const bleed = cellSize;

      renderer.setSize(width + bleed * 2, height + bleed * 2);
      renderer.domElement.style.left = `${-bleed}px`;
      renderer.domElement.style.top = `${-bleed}px`;

      uniforms.uResolution.value.set(width, height);
      uniforms.uCellSize.value = cellSize;
      uniforms.uBleed.value = bleed;
      uniforms.uRadius.value = width * config.radius;
    }

    function updateMouse(event: PointerEvent) {
      const rect = container!.getBoundingClientRect();
      targetMouse.set(event.clientX - rect.left, rect.height - (event.clientY - rect.top));
    }

    const onEnter = (event: PointerEvent) => {
      updateMouse(event);
      mouse.copy(targetMouse);
      isHovered = true;
    };
    const onLeave = () => {
      isHovered = false;
    };

    container.addEventListener("pointerenter", onEnter);
    container.addEventListener("pointermove", updateMouse);
    container.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);
    resize();

    renderer.setAnimationLoop(() => {
      mouse.lerp(targetMouse, config.mouseEase);
      uniforms.uHover.value += ((isHovered ? 1 : 0) - uniforms.uHover.value) * config.hoverEase;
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

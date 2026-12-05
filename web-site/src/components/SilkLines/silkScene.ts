// Silk Lines arka planını bir kutuya kurar (SilkLines kullanır; başka demolar da paylaşabilir).
import * as THREE from "three";
import { silkFragment, silkVertex } from "./silkShader";

export const SILK_CONFIG = {
  colors: ["#3f3f3f", "#262626", "#09050c"], // açık çizgi · orta · en koyu
  linesBlur: 0.49,
  noise: 0.02, // gren
  linesAmount: 5,
  backgroundScale: 3,
  offsetSpeed: 5e-5, // kare başına ofset adımı
  mouseEase: 0.02,
};

// 0.1 ile 5 arasında gidip gelen değer (orijinaldeki ping-pong)
function pingPong(u: { value: number }, up: { current: boolean }, step: number, min: number, max: number) {
  if (u.value >= max && up.current) up.current = false;
  else if (u.value <= min && !up.current) up.current = true;
  u.value += up.current ? step : -step;
}

/**
 * Silk shader'ını başka bir sahneye tam ekran arka plan quad'ı olarak koymak için (GlassBubbles).
 * Aynı sahnede olunca cam (transmission) malzemeler ipeği kırarak gösterir.
 */
export function createSilkBackdrop() {
  const color = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  const uniforms = {
    uColor1: { value: color(SILK_CONFIG.colors[0]) },
    uColor2: { value: color(SILK_CONFIG.colors[1]) },
    uColor3: { value: color(SILK_CONFIG.colors[2]) },
    uPlaneRes: { value: new THREE.Vector2(1, 1) },
    uMouse2D: { value: new THREE.Vector2(1, 1) },
    uLinesBlur: { value: SILK_CONFIG.linesBlur },
    uNoise: { value: SILK_CONFIG.noise },
    uOffsetX: { value: 0.34 },
    uOffsetY: { value: 0 },
    uLinesAmount: { value: SILK_CONFIG.linesAmount },
    uBackgroundScale: { value: SILK_CONFIG.backgroundScale },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: silkVertex, fragmentShader: silkFragment, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  const upX = { current: true };
  const upY = { current: true };
  const target = new THREE.Vector2(1, 1);
  return {
    mesh,
    setSize: (w: number, h: number) => uniforms.uPlaneRes.value.set(w, h),
    setMouse: (x: number, y: number) => target.set(x, y),
    tick() {
      pingPong(uniforms.uOffsetX, upX, SILK_CONFIG.offsetSpeed, 0.1, 5);
      pingPong(uniforms.uOffsetY, upY, SILK_CONFIG.offsetSpeed, 0.1, 5);
      uniforms.uMouse2D.value.lerp(target, SILK_CONFIG.mouseEase);
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

// interactive: imleç uMouse2D'yi değiştirsin mi (orijinalde sabit 1, 1)
export function createSilk(host: HTMLElement, { interactive = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false });
  renderer.setPixelRatio(Math.min(1, devicePixelRatio));
  // Renkler doğrudan kullanılsın, dönüşüm yok (orijinal: flat + linear)
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(renderer.domElement);

  const color = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  const uniforms = {
    uColor1: { value: color(SILK_CONFIG.colors[0]) },
    uColor2: { value: color(SILK_CONFIG.colors[1]) },
    uColor3: { value: color(SILK_CONFIG.colors[2]) },
    uPlaneRes: { value: new THREE.Vector2(1, 1) },
    uMouse2D: { value: new THREE.Vector2(1, 1) },
    uLinesBlur: { value: SILK_CONFIG.linesBlur },
    uNoise: { value: SILK_CONFIG.noise },
    uOffsetX: { value: 0.34 },
    uOffsetY: { value: 0 },
    uLinesAmount: { value: SILK_CONFIG.linesAmount },
    uBackgroundScale: { value: SILK_CONFIG.backgroundScale },
  };

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: silkVertex, fragmentShader: silkFragment, depthTest: false });
  scene.add(new THREE.Mesh(geometry, material));

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uPlaneRes.value.set(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const target = new THREE.Vector2(1, 1);
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    target.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onLeave = () => target.set(1, 1);
  if (interactive) {
    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
  }

  const upX = { current: true };
  const upY = { current: true };
  renderer.setAnimationLoop(() => {
    pingPong(uniforms.uOffsetX, upX, SILK_CONFIG.offsetSpeed, 0.1, 5);
    pingPong(uniforms.uOffsetY, upY, SILK_CONFIG.offsetSpeed, 0.1, 5);
    uniforms.uMouse2D.value.lerp(target, SILK_CONFIG.mouseEase);
    renderer.render(scene, camera);
  });

  return () => {
    renderer.setAnimationLoop(null);
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

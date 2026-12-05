// Referans: giats.me imleç efekti. Küçük bir akışkan simülasyonu (Navier–Stokes, "stable fluids"):
// imleç hareketi hız + mürekkep (density) bırakır; girdap (curl / vorticity), basınç çözümü
// ve advection ile mürekkep dağılıp söner. Sonuç siyah zemin üzerine açık renk çizilir;
// canvas mix-blend-mode: difference ile sayfanın üstüne konur, iz geçtiği yeri tersine çevirir.
import * as THREE from "three";

export const FLUID_CONFIG = {
  intensity: 5, // son görüntüde mürekkep parlaklığı (× 1e-4)
  force: 1, // imleç hızının etkisi
  curl: 1, // girdap kuvveti
  radius: 0.14, // fırça yarıçapı (/100)
  swirl: 3, // basınç çözümü iterasyonu
  pressure: 0, // her karede kalan basınç oranı
  densityDissipation: 0.965, // mürekkebin sönme hızı (1 = hiç sönmez)
  velocityDissipation: 0.93,
  dyeRes: 256, // mürekkep dokusu çözünürlüğü
  simRes: 50, // hız / basınç çözünürlüğü
  color: "#f0f4f1",
  dpr: 0.5, // canvas çözünürlüğü: düşük tutmak yumuşak görünüm + performans sağlar
};

// Komşu hücre koordinatlarını hazırlayan ortak vertex shader
const baseVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform vec2 texelSize;
  void main() {
    vUv = uv;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(position, 1.0);
  }
`;

const head = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
`;

const SHADERS = {
  // imleç noktasına gauss lekesi ekler (hız veya mürekkep)
  splat: `${head}
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 uColor;
    uniform vec2 uPointer;
    uniform float uRadius;
    void main() {
      vec2 p = vUv - uPointer;
      p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / uRadius) * uColor;
      gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + splat, 1.0);
    }`,
  curl: `${head}
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      gl_FragColor = vec4(R - L - T + B, 0.0, 0.0, 1.0);
    }`,
  vorticity: `${head}
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float uCurlValue;
    uniform float dt;
    void main() {
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = vec2(abs(T) - abs(B), abs(R) - abs(L)) * 0.5;
      force /= length(force) + 1.0;
      force *= uCurlValue * C;
      force.y *= -1.0;
      vec2 vel = texture2D(uVelocity, vUv).xy;
      gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);
    }`,
  divergence: `${head}
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) L = -C.x;
      if (vR.x > 1.0) R = -C.x;
      if (vT.y > 1.0) T = -C.y;
      if (vB.y < 0.0) B = -C.y;
      gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
    }`,
  clear: `${head}
    uniform sampler2D uTexture;
    uniform float uClearValue;
    void main() { gl_FragColor = uClearValue * texture2D(uTexture, vUv); }`,
  pressure: `${head}
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    void main() {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float divergence = texture2D(uDivergence, vUv).x;
      gl_FragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
    }`,
  gradient: `${head}
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 velocity = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }`,
  advection: `${head}
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform float dt;
    uniform float uDissipation;
    void main() {
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
      gl_FragColor = uDissipation * texture2D(uSource, coord);
      gl_FragColor.a = 1.0;
    }`,
  // son görüntü: siyah zemin, mürekkep miktarı kadar açık renk
  display: `${head}
    uniform sampler2D tFluid;
    uniform vec3 uColor;
    uniform float uIntensity;
    void main() {
      float amount = length(texture2D(tFluid, vUv).rgb);
      // orijinal: mix(siyah, uColor * amount, amount * uIntensity), oran 1'i aşabilir (daha parlak)
      vec3 color = uColor * amount * amount * uIntensity;
      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }`,
};

type Shader = keyof typeof SHADERS;

export function createFluid(host: HTMLElement, eventTarget: HTMLElement | Window = window) {
  const cfg = FLUID_CONFIG;
  const mobile = window.innerWidth < 812;
  const dyeRes = mobile ? 64 : cfg.dyeRes;
  const simRes = mobile ? 16 : cfg.simRes;
  const radius = mobile ? 0.11 : cfg.radius;
  const densityDissipation = mobile ? 0.96 : cfg.densityDissipation;

  const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false, alpha: false });
  renderer.setPixelRatio(Math.min(cfg.dpr, devicePixelRatio));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(renderer.domElement);

  const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false } as const;
  const target = (size: number, filter: THREE.MagnificationTextureFilter) =>
    new THREE.WebGLRenderTarget(size, size, { ...rtOpts, minFilter: filter, magFilter: filter });
  const doubleTarget = (size: number, filter: THREE.MagnificationTextureFilter) => {
    const t = { read: target(size, filter), write: target(size, filter), swap: () => ([t.read, t.write] = [t.write, t.read]) };
    return t;
  };
  const density = doubleTarget(dyeRes, THREE.LinearFilter);
  const velocity = doubleTarget(simRes, THREE.LinearFilter);
  const pressure = doubleTarget(simRes, THREE.NearestFilter);
  const divergence = target(simRes, THREE.NearestFilter);
  const curl = target(simRes, THREE.NearestFilter);

  const texelSize = new THREE.Vector2();
  const materials = {} as Record<Shader, THREE.ShaderMaterial>;
  (Object.keys(SHADERS) as Shader[]).forEach((name) => {
    materials[name] = new THREE.ShaderMaterial({
      vertexShader: baseVertex,
      fragmentShader: SHADERS[name],
      uniforms: {
        texelSize: { value: texelSize },
        dt: { value: 0.016 },
        uTarget: { value: null },
        uVelocity: { value: null },
        uSource: { value: null },
        uCurl: { value: null },
        uPressure: { value: null },
        uDivergence: { value: null },
        uTexture: { value: null },
        tFluid: { value: null },
        aspectRatio: { value: 1 },
        uColor: { value: new THREE.Vector3() },
        uPointer: { value: new THREE.Vector2() },
        uRadius: { value: radius / 100 },
        uCurlValue: { value: cfg.curl },
        uClearValue: { value: cfg.pressure },
        uDissipation: { value: 1 },
        uIntensity: { value: cfg.intensity * 1e-4 },
      },
      depthTest: false,
      depthWrite: false,
    });
  });
  materials.display.uniforms.uColor.value = new THREE.Vector3(...new THREE.Color(cfg.color).toArray());

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const geometry = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geometry, materials.splat);
  scene.add(quad);

  const pass = (name: Shader, uniforms: Record<string, unknown>, out: THREE.WebGLRenderTarget | null) => {
    const m = materials[name];
    for (const [k, v] of Object.entries(uniforms)) m.uniforms[k].value = v;
    quad.material = m;
    renderer.setRenderTarget(out);
    renderer.render(scene, camera);
  };

  let width = 1;
  let height = 1;
  const resize = () => {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    renderer.setSize(width, height, false);
    const r = width / (height + 400); // orijinaldeki oran
    texelSize.set(1 / (simRes * r), 1 / simRes);
    materials.splat.uniforms.aspectRatio.value = width / height;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // İmleç: her harekette bir "splat" kuyruğa eklenir (konum + hız)
  const splats: { x: number; y: number; vx: number; vy: number }[] = [];
  const last = new THREE.Vector2();
  let started = false;
  const onMove = (e: Event) => {
    const p = e as PointerEvent;
    const rect = host.getBoundingClientRect();
    const x = p.clientX - rect.left;
    const y = p.clientY - rect.top;
    if (!started) {
      started = true;
      last.set(x, y);
      return;
    }
    const dx = x - last.x;
    const dy = y - last.y;
    last.set(x, y);
    splats.push({ x: x / width, y: 1 - y / height, vx: dx * cfg.force, vy: -dy * cfg.force });
  };
  eventTarget.addEventListener("pointermove", onMove, { passive: true });

  renderer.setAnimationLoop(() => {
    while (splats.length) {
      const s = splats.pop()!;
      const common = { uPointer: new THREE.Vector2(s.x, s.y), uColor: new THREE.Vector3(s.vx, s.vy, 10) };
      pass("splat", { ...common, uTarget: velocity.read.texture }, velocity.write);
      velocity.swap();
      pass("splat", { ...common, uTarget: density.read.texture }, density.write);
      density.swap();
    }
    pass("curl", { uVelocity: velocity.read.texture }, curl);
    pass("vorticity", { uVelocity: velocity.read.texture, uCurl: curl.texture }, velocity.write);
    velocity.swap();
    pass("divergence", { uVelocity: velocity.read.texture }, divergence);
    pass("clear", { uTexture: pressure.read.texture }, pressure.write);
    pressure.swap();
    for (let i = 0; i < cfg.swirl; i++) {
      pass("pressure", { uPressure: pressure.read.texture, uDivergence: divergence.texture }, pressure.write);
      pressure.swap();
    }
    pass("gradient", { uPressure: pressure.read.texture, uVelocity: velocity.read.texture }, velocity.write);
    velocity.swap();
    pass("advection", { uVelocity: velocity.read.texture, uSource: velocity.read.texture, uDissipation: cfg.velocityDissipation }, velocity.write);
    velocity.swap();
    pass("advection", { uVelocity: velocity.read.texture, uSource: density.read.texture, uDissipation: densityDissipation }, density.write);
    density.swap();
    pass("display", { tFluid: density.read.texture }, null);
  });

  return () => {
    renderer.setAnimationLoop(null);
    ro.disconnect();
    eventTarget.removeEventListener("pointermove", onMove);
    [density.read, density.write, velocity.read, velocity.write, pressure.read, pressure.write, divergence, curl].forEach((t) => t.dispose());
    Object.values(materials).forEach((m) => m.dispose());
    geometry.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

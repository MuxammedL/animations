// Poster Stack çalışma zamanı: paper-stack.js'in sade portu (referans: chande-poster.js + paper-stack.js).
//  1. deform(): kağıt UZAMAZ; havadaki kısım masaya teğet bir DAİRE YAYI. Temas çizgisi ön kenardan
//     arka kenara süpürür (twist ile bir köşe önce değer), uçarken rüzgâr dalgası kağıdı oynatır.
//  2. impact() + integrate(): yeni sayfa konunca alttakilere itki verilir: uzak kenar MENTEŞE gibi
//     kalkar, düşenin yönünde hafif kayar, döner, biraz çöker; sönümlü yaylarla durulur.
//  3. head: tek sayı her şeyi yönetir (2.5 = iki sayfa yatıyor, üçüncüsü yarı yolda). Scroll bunu sürer.
//  4. outro: son sayfadan sonra bir adım daha: alt ortadan eş merkezli renk halkaları ekranı kaplar.
import * as THREE from "three";

const P = {
  size: 0.84,
  thickness: 0.007,
  scatter: 0.3,
  entry: { from: 42, travel: 1.2, lift: 0.5, tilt: 24, spin: 7, air: 0.42 },
  curl: { bend: 88, twist: 0.16, cross: 0.35, flutter: 0.55, flutterFreq: 7 },
  physics: { push: 1, decay: 0.55, freq: 3.2, damping: 0.24, slide: 0.35, nudge: 0.12, yaw: 0.6, dip: 0.5 },
  camera: { tilt: 24, fov: 30, margin: 0.06 },
  light: { key: 1.4, azimuth: 318, elevation: 54, ambient: 0.6, shadow: 0.5, softness: 2.6, fill: 0.22 },
  segments: 40,
  back: "#E8E2D6",
  outro: { colors: ["#0B0B0B", "#C8F08A", "#FFFFFF", "#1D4A2B", "#C8F08A", "#5BE83B", "#FDFBF4"], stagger: 0.05, hold: 0.14, scale: 1.06 },
};

export type SheetDef = { src: string; x: number; y: number; rot: number; scale?: number; from?: number };

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const clamp01 = (v: number) => clamp(v, 0, 1);
const RAD = Math.PI / 180;
const easeIO = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); // power2 inOut
};
const easeOutLin = (t: number) => clamp01(t);
// sayfa indeksine göre sabit gürültü: aynı yığın her açılışta aynı görünür
const noise = (i: number, salt: number) => {
  const x = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};

type Sheet = {
  index: number;
  cfg: SheetDef;
  w: number;
  h: number;
  geom: THREE.PlaneGeometry;
  base: Float32Array;
  node: THREE.Group;
  travelAngle: number;
  reach: number;
  yawTotal: number;
  restX: number;
  restZ: number;
  restYaw: number;
  flat: boolean;
  flapX: number; flapZ: number; vFlapX: number; vFlapZ: number;
  slideX: number; slideZ: number; vSlideX: number; vSlideZ: number;
  dip: number; vDip: number; dyaw: number; vDyaw: number;
  flutter: number; vFlutter: number;
};
type Field = { cx: number; cz: number; dx: number; dz: number; amp: number; reach: number };

function deform(s: Sheet, pr: number, fields: Field[]) {
  const arr = s.geom.attributes.position.array as Float32Array;
  const n = s.base.length / 3;
  const a = s.travelAngle - s.yawTotal;
  const tx = Math.cos(a);
  const tz = Math.sin(a);
  const tmax = Math.abs(tx) * s.w * 0.5 + Math.abs(tz) * s.h * 0.5;
  const L = 2 * tmax || 1;
  const Lp = 2 * (Math.abs(tz) * s.w * 0.5 + Math.abs(tx) * s.h * 0.5) || 1;
  // rüzgâr: havadayken eğrilik "nefes alır", serbest kenar dalgalanır; konunca söner
  const air = s.index % 2 === 1 ? clamp01(1 - pr) ** 0.7 : 0;
  const T = performance.now() / 1000;
  const ph = s.index * 1.91 + pr * 9;
  const wob = 1 + air * 0.28 * Math.sin(T * 1.7 + ph);
  const k = (Math.max(0.6, P.curl.bend) * RAD * wob) / L;
  const rAmp = air * 0.035 * L;
  const fAmp = air * 0.05 * L;
  const fSide = Math.sin(T * 2.3 + ph * 0.7);
  const fLift = Math.sin(T * 3.1 + ph * 1.3);
  const dMax = (168 * RAD) / k;
  const twist = P.curl.twist;
  const cross = P.curl.cross * L * 0.12;
  const prEff = pr * (1 + Math.abs(twist)) - Math.abs(twist) * 0.5; // twist: son köşe de değsin
  const flutter = s.flutter * L;
  const cyaw = Math.cos(s.yawTotal);
  const syaw = Math.sin(s.yawTotal);
  const ox = s.node.position.x;
  const oz = s.node.position.z;
  for (let i = 0; i < n; i++) {
    const x0 = s.base[i * 3];
    const z0 = s.base[i * 3 + 2];
    const t = x0 * tx + z0 * tz; // uçuş yönünde
    const nn = -x0 * tz + z0 * tx; // yana
    const e = tmax - t;
    const ec = (prEff + twist * (nn / Lp)) * L;
    let tOut = t;
    let y = 0;
    const d = e - ec;
    if (d > 0) {
      const phi = k * Math.min(d, dMax);
      tOut = tmax - ec - Math.sin(phi) / k;
      y = (1 - Math.cos(phi)) / k;
      if (d > dMax) {
        const extra = d - dMax;
        tOut -= Math.cos(phi) * extra;
        y += Math.sin(phi) * extra;
      }
      const un = nn / Lp;
      y += cross * clamp01(d / (0.35 * L)) * 4 * un * un; // yanal oluk
      if (air > 0.001) {
        const free = clamp01(d / L);
        y += rAmp * free * Math.sin((d / L) * 1.6 * Math.PI * 2 - T * 5.5 - ph);
        y += fAmp * free * free * (fLift + 1.6 * un * fSide);
      }
    }
    // alttaki sayfaların kalkan kenarları: üstteki ne üzerindeyse onunla kalkar (iç içe geçmez)
    if (fields.length) {
      const wx = ox + x0 * cyaw + z0 * syaw;
      const wz = oz - x0 * syaw + z0 * cyaw;
      for (const fd of fields) {
        const q = clamp01(((wx - fd.cx) * fd.dx + (wz - fd.cz) * fd.dz) / fd.reach);
        y += fd.amp * q * q;
      }
    }
    if (Math.abs(flutter) > 1e-7) {
      const sq = clamp01((e / L - 0.3) / 0.7);
      y += flutter * sq * sq;
    }
    arr[i * 3] = tOut * tx - nn * tz;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = tOut * tz + nn * tx;
  }
  s.geom.attributes.position.needsUpdate = true;
  s.geom.computeVertexNormals();
  s.geom.computeBoundingSphere();
}

function impact(sheets: Sheet[], k: number, gain: number) {
  const S = sheets[k];
  const px = S.restX + Math.cos(S.travelAngle) * S.reach;
  const pz = S.restZ + Math.sin(S.travelAngle) * S.reach;
  const tx = Math.cos(S.travelAngle);
  const tz = Math.sin(S.travelAngle);
  const ph = P.physics;
  const w = 2 * Math.PI * ph.freq; // tepe genlik ≈ v / ω → hedef genlik × ω
  for (let j = k - 1; j >= 0; j--) {
    const s = sheets[j];
    const amp = ph.push * Math.pow(ph.decay, k - j - 1) * gain;
    if (amp < 1e-4) break;
    const ref = (s.w + s.h) * 0.5;
    const rx = px - s.restX;
    const rz = pz - s.restZ;
    const half = Math.max(1e-4, Math.hypot(s.w, s.h) * 0.5);
    const len = Math.hypot(rx, rz) || 1e-6;
    const lever = 0.35 + 0.65 * clamp(len / half, 0, 1);
    const flap = ref * 0.075 * amp * lever * w;
    s.vFlapX += (-rx / len) * flap; // temas noktasının UZAĞINDAKİ kenar kalkar
    s.vFlapZ += (-rz / len) * flap;
    const slide = ref * 0.06 * amp * ph.slide * w * 0.7;
    s.vSlideX += tx * slide;
    s.vSlideZ += tz * slide;
    s.vDip -= P.thickness * 0.8 * amp * ph.dip * w * 1.3;
    const nz = noise(j * 7 + k, 5);
    const twistDir = clamp((rx * tz - rz * tx) / (half * half), -1, 1) + Math.sign(nz || 1) * (0.4 + Math.abs(nz) * 0.5);
    s.vDyaw += 0.05 * amp * ph.yaw * twistDir * w * 0.8;
  }
  S.vFlutter += 0.035 * P.curl.flutter * gain * 2 * Math.PI * P.curl.flutterFreq; // konanın kuyruk çırpması
}

function integrate(sheets: Sheet[], dt: number) {
  const w = 2 * Math.PI * P.physics.freq;
  const z = P.physics.damping;
  const wf = 2 * Math.PI * P.curl.flutterFreq;
  const step = (x: number, v: number, om: number, ze: number): [number, number] => {
    const nv = v + (-om * om * x - 2 * ze * om * v) * dt;
    return [x + nv * dt, nv];
  };
  for (const s of sheets) {
    [s.flapX, s.vFlapX] = step(s.flapX, s.vFlapX, w, z);
    [s.flapZ, s.vFlapZ] = step(s.flapZ, s.vFlapZ, w, z);
    [s.slideX, s.vSlideX] = step(s.slideX, s.vSlideX, w * 0.7, z * 1.6);
    [s.slideZ, s.vSlideZ] = step(s.slideZ, s.vSlideZ, w * 0.7, z * 1.6);
    [s.dip, s.vDip] = step(s.dip, s.vDip, w * 1.3, z * 1.2);
    [s.dyaw, s.vDyaw] = step(s.dyaw, s.vDyaw, w * 0.8, z * 1.4);
    [s.flutter, s.vFlutter] = step(s.flutter, s.vFlutter, wf, 0.16);
  }
}

const quiet = (s: Sheet) => Math.abs(s.flapX) < 2e-5 && Math.abs(s.flapZ) < 2e-5 && Math.abs(s.flutter) < 2e-5 && Math.abs(s.vFlapX) < 2e-4 && Math.abs(s.vFlapZ) < 2e-4 && Math.abs(s.vFlutter) < 2e-4;

export function mountStack(host: HTMLElement, defs: SheetDef[], bg: string) {
  const canvas = document.createElement("canvas");
  canvas.className = "poster-stack__canvas";
  host.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(P.camera.fov, 1, 0.05, 60);
  camera.up.set(0, 0, -1);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(new THREE.AmbientLight(0xffffff, P.light.ambient));
  const key = new THREE.DirectionalLight(0xffffff, P.light.key);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = P.light.softness;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffffff, P.light.fill);
  scene.add(fill);

  // outro: tam ekran quad + eş merkezli halka shader'ı
  const N_RING = P.outro.colors.length;
  const ou = {
    uColors: { value: P.outro.colors.map((c) => new THREE.Color(c)) },
    uRadii: { value: new Float32Array(N_RING) },
    uOrigin: { value: new THREE.Vector2(0.5, 0) },
    uAspect: { value: 1 },
    uAA: { value: 0.002 },
  };
  const overlayScene = new THREE.Scene();
  const overlayCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: ou,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        #define N ${N_RING}
        uniform vec3 uColors[N]; uniform float uRadii[N]; uniform vec2 uOrigin; uniform float uAspect; uniform float uAA;
        varying vec2 vUv;
        void main() {
          float d = length(vec2((vUv.x - uOrigin.x) * uAspect, vUv.y - uOrigin.y));
          vec3 rgb = vec3(0.0); float alpha = 0.0;
          for (int i = 0; i < N; i++) {
            float r = uRadii[i];
            if (r <= 0.0) continue;
            float a = 1.0 - smoothstep(r - uAA, r + uAA, d);
            rgb = mix(rgb, uColors[i], a); alpha = max(alpha, a);
          }
          if (alpha <= 0.002) discard;
          gl_FragColor = vec4(rgb, alpha);
          #include <colorspace_fragment>
        }`,
    }),
  );
  quad.frustumCulled = false;
  overlayScene.add(quad);

  let AW = 1;
  let AH = 9 / 16;
  let aspect = 16 / 9;
  const sheets: Sheet[] = [];
  let head = 0;
  let landed = 0;

  const fitCamera = () => {
    const tilt = P.camera.tilt * RAD;
    const top = Math.max(0.02, (defs.length + 1) * P.thickness);
    camera.aspect = aspect;
    const dir = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt));
    const target = new THREE.Vector3(0, top * 0.5, 0);
    const corners: THREE.Vector3[] = [];
    for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) corners.push(new THREE.Vector3(sx * AW, 0, sz * AH), new THREE.Vector3(sx * AW, top, sz * AH));
    // eğik perspektifte kapalı çözüm yok: 4 köşeyi izdüşür, mesafeyi birkaç turda ayarla
    let d = 2.2;
    for (let pass = 0; pass < 5; pass++) {
      camera.position.copy(dir).multiplyScalar(d).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      let extent = 0;
      for (const c of corners) {
        const p = c.clone().project(camera);
        extent = Math.max(extent, Math.abs(p.x), Math.abs(p.y));
      }
      d *= extent / (1 - P.camera.margin);
    }
    camera.position.copy(dir).multiplyScalar(d).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    const az = P.light.azimuth * RAD;
    const el = P.light.elevation * RAD;
    key.position.set(Math.cos(az) * Math.cos(el) * 3.2, Math.sin(el) * 3.2, Math.sin(az) * Math.cos(el) * 3.2);
    const span = Math.max(AW, AH) * 1.5;
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.1, far: 12 });
    key.shadow.camera.updateProjectionMatrix();
    fill.position.set(-key.position.x, 2.2, -key.position.z);
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h;
    AW = 1;
    AH = h / w;
    fitCamera();
    // sayfalar çerçeve boyutuna bağlı: yeniden ölç
    for (const s of sheets) build(s.index, s.cfg, (s.node.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.map!.image as HTMLImageElement, s);
  };

  const loader = new THREE.TextureLoader();
  function build(index: number, cfg: SheetDef, img: HTMLImageElement, prev?: Sheet) {
    const box = P.size * (cfg.scale ?? 1);
    const ar = img.naturalWidth / img.naturalHeight;
    let w = AW * box * 0.5;
    let h = w / ar;
    if (h > AH * box) {
      h = AH * box;
      w = h * ar;
    }
    const geom = new THREE.PlaneGeometry(w, h, P.segments, Math.max(6, Math.round(P.segments * (h / w))));
    geom.rotateX(-Math.PI / 2);
    if (prev) {
      prev.geom.dispose();
      prev.geom = geom;
      prev.base = Float32Array.from(geom.attributes.position.array);
      prev.w = w;
      prev.h = h;
      prev.flat = false;
      for (const m of prev.node.children as THREE.Mesh[]) m.geometry = geom;
      return prev;
    }
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    const front = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, side: THREE.FrontSide, shadowSide: THREE.DoubleSide }));
    front.castShadow = front.receiveShadow = true;
    const back = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color: P.back, roughness: 0.95, side: THREE.BackSide }));
    back.castShadow = true;
    const node = new THREE.Group();
    node.add(front, back);
    node.visible = false;
    scene.add(node);
    const travelAngle = ((cfg.from ?? P.entry.from) + 180) * RAD;
    const s: Sheet = {
      index, cfg, w, h, geom, base: Float32Array.from(geom.attributes.position.array), node, travelAngle,
      reach: 0, yawTotal: 0, restX: 0, restZ: 0, restYaw: 0, flat: false,
      flapX: 0, flapZ: 0, vFlapX: 0, vFlapZ: 0, slideX: 0, slideZ: 0, vSlideX: 0, vSlideZ: 0, dip: 0, vDip: 0, dyaw: 0, vDyaw: 0, flutter: 0, vFlutter: 0,
    };
    return s;
  }

  let ready = false;
  Promise.all(defs.map((d) => loader.loadAsync(d.src).then((t) => t.image as HTMLImageElement))).then((imgs) => {
    imgs.forEach((img, i) => sheets.push(build(i, defs[i], img)));
    ready = true;
    resize();
  });

  const progressOf = (i: number) => clamp01(head - i);
  const countLanded = () => sheets.reduce((n, _, i) => n + (progressOf(i) > P.entry.air ? 1 : 0), 0);
  const restPose = (s: Sheet) => {
    const sc = P.scatter;
    let x = s.cfg.x * AW + noise(s.index, 1) * sc * 0.03 * AW;
    let z = s.cfg.y * AH + noise(s.index, 2) * sc * 0.03 * AH;
    let yaw = (s.cfg.rot + noise(s.index, 3) * sc * 6) * RAD;
    // üste konanlar alttakini biraz iter; her karede baştan hesap → geri sarınca eski haline döner
    for (let k = s.index + 1; k < sheets.length; k++) {
      const above = sheets[k];
      const q = clamp01((progressOf(k) - P.entry.air) / (1 - P.entry.air));
      if (q <= 0) continue;
      const wgt = q * P.physics.nudge * Math.pow(P.physics.decay, k - s.index - 1) * above.h * 0.15;
      x += Math.cos(above.travelAngle) * wgt;
      z += Math.sin(above.travelAngle) * wgt;
      yaw += noise(k * 7 + s.index, 4) * wgt * 1.6;
    }
    s.restX = x;
    s.restZ = z;
    s.restYaw = yaw;
  };

  const tiltAxis = new THREE.Vector3();
  const qYaw = new THREE.Quaternion();
  const qTilt = new THREE.Quaternion();
  const YAXIS = new THREE.Vector3(0, 1, 0);

  const update = (dt: number) => {
    const air = P.entry.air;
    for (const s of sheets) s.reach = (Math.abs(Math.cos(s.travelAngle)) * s.w + Math.abs(Math.sin(s.travelAngle)) * s.h) * 0.5;
    const nl = countLanded();
    if (nl > landed) for (let k = landed; k < nl; k++) impact(sheets, k, 1);
    else if (nl < landed) for (let k = nl; k < landed; k++) impact(sheets, k, 0.45);
    landed = nl;
    integrate(sheets, dt);
    const fields: Field[] = [];
    for (const s of sheets) {
      restPose(s);
      const q = progressOf(s.index);
      const approach = clamp01(q / air);
      const ap = easeIO(approach);
      const pr = easeIO(clamp01((q - air) / (1 - air)));
      const away = 1 - ap;
      const dist = away * P.entry.travel * s.reach * 2;
      s.yawTotal = s.restYaw + s.dyaw + away * P.entry.spin * RAD;
      const rest = (s.index + 1) * P.thickness;
      const py = rest + s.dip + away * P.entry.lift * Math.max(s.w, s.h);
      s.node.position.set(s.restX + s.slideX - Math.cos(s.travelAngle) * dist, Math.max(py, rest - P.thickness * 0.6), s.restZ + s.slideZ - Math.sin(s.travelAngle) * dist);
      qYaw.setFromAxisAngle(YAXIS, s.yawTotal);
      const tiltAngle = away * P.entry.tilt * RAD;
      if (Math.abs(tiltAngle) > 1e-5) {
        tiltAxis.set(-Math.sin(s.travelAngle), 0, Math.cos(s.travelAngle)).normalize();
        qTilt.setFromAxisAngle(tiltAxis, -tiltAngle);
        s.node.quaternion.copy(qTilt).multiply(qYaw);
      } else s.node.quaternion.copy(qYaw);
      s.node.visible = q > 0;
      const flapAmp = Math.hypot(s.flapX, s.flapZ);
      if (flapAmp > 1e-6) {
        const dx = s.flapX / flapAmp;
        const dz = s.flapZ / flapAmp;
        const lx = dx * Math.cos(-s.yawTotal) - dz * Math.sin(-s.yawTotal);
        const lz = dx * Math.sin(-s.yawTotal) + dz * Math.cos(-s.yawTotal);
        fields.push({ cx: s.node.position.x, cz: s.node.position.z, dx, dz, amp: flapAmp, reach: Math.abs(lx) * s.w * 0.5 + Math.abs(lz) * s.h * 0.5 || 1 });
      }
      if (pr >= 1 && quiet(s) && !fields.length) {
        if (!s.flat) {
          s.geom.attributes.position.array.set(s.base);
          s.geom.attributes.position.needsUpdate = true;
          s.geom.computeVertexNormals();
          s.flat = true;
        }
      } else if (q > 0) {
        deform(s, pr, fields);
        s.flat = false;
      }
    }
    // outro halkaları
    const op = clamp01(head - sheets.length);
    const o = P.outro;
    let rMax = 0;
    for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) rMax = Math.max(rMax, Math.hypot((cx - 0.5) * aspect, cy));
    rMax *= o.scale;
    const span = Math.max(0.05, 1 - o.hold - (N_RING - 1) * o.stagger);
    for (let i = 0; i < N_RING; i++) ou.uRadii.value[i] = op > 0 ? easeOutLin((op - i * o.stagger) / span) * rMax : 0;
    ou.uAspect.value = aspect;
    ou.uAA.value = 1.2 / Math.max(1, canvas.height);
  };

  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!ready) return;
    update(dt);
    renderer.autoClear = true;
    renderer.render(scene, camera);
    if (ou.uRadii.value[0] > 0) {
      renderer.autoClear = false;
      renderer.render(overlayScene, overlayCam);
    }
  };
  raf = requestAnimationFrame(loop);
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  return {
    /** 0 … sayfa sayısı + 1 (son adım = outro) */
    setHead(v: number) {
      head = v;
    },
    steps: defs.length + 1,
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      canvas.remove();
    },
  };
}

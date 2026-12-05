// Glass Bubbles sahnesi. Referans: giats.me hero (R3F + rapier). Rapier yerine küçük bir fizik:
//  - Yerçekimi yok. Her küre her karede kendi Lissajous benzeri hedefine 0.5'lik bir itki alır
//    (orijinaldeki formül), lineer sönüm 50 (rapier: v *= 1 / (1 + dt·50)) → ağır, yağ içinde süzülür.
//  - Küre-küre çarpışması: iç içe girenleri ayır + yaklaşma hızını sön (esnek olmayan).
//  - Bizim eklediğimiz: imleç görünmez bir küre gibi davranır ve kürelerin arasından geçerken iter.
// Malzemeler: 5 cam (transmission, ior 1.5, dispersion ≈ kromatik sapma), 7 koyu mürekkep, kalanlar
// 5 sn'de bir paletteki sıradaki renge yumuşakça geçer. Işık: stüdyo HDR'ı (Poly Haven, CC0).
// İpek arka plan aynı sahnede çizilir, böylece cam küreler ipeği kırarak gösterir.
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { createSilkBackdrop } from "../SilkLines/silkScene";

export const BUBBLES = {
  palette: ["#8A2BE2", "#FF1493", "#FFFF00", "#DC143C"],
  ink: "#1A1A1A",
  total: 18, // mobil: 12
  glass: 5, // mobil: 3
  ink_count: 7, // mobil: 4
  colorEvery: 5000, // ms
  impulse: 0.5,
  damping: 50,
  pointerRadius: 1.6,
  hdr: "/hdr/studio_small_09_1k.hdr",
};

const rf = (n: number) => (Math.random() - 0.5) * n; // randFloatSpread
const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

type Body = { p: THREE.Vector3; v: THREE.Vector3; r: number; f: number; fx: number; fy: number; fz: number };

export function mountBubbles(host: HTMLElement) {
  const mobile = matchMedia("(max-width: 768px)").matches;
  const total = mobile ? 12 : BUBBLES.total;
  const glassN = mobile ? 3 : BUBBLES.glass;
  const inkN = mobile ? 4 : BUBBLES.ink_count;
  const solidN = total - glassN;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "glass-bubbles__gl";
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
  camera.position.set(0, 0, 20);
  const silk = createSilkBackdrop();
  scene.add(silk.mesh);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTex: THREE.Texture | null = null;
  new HDRLoader().load(BUBBLES.hdr, (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    envTex = pmrem.fromEquirectangular(hdr).texture;
    scene.environment = envTex;
    hdr.dispose();
  });

  const geo = new THREE.SphereGeometry(1, 48, 32);
  const solidMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    transmission: 1,
    roughness: 0,
    thickness: 4,
    ior: 1.5,
    dispersion: 3,
    clearcoat: 1,
    attenuationDistance: 0.5,
    attenuationColor: new THREE.Color("white"),
    envMapIntensity: 1,
  });
  const solids = new THREE.InstancedMesh(geo, solidMat, solidN);
  const glass = new THREE.InstancedMesh(geo, glassMat, glassN);
  scene.add(solids, glass);

  // gövdeler: önce opaklar (ilk inkN tanesi mürekkep), sonra camlar
  const bodies: Body[] = [];
  for (let i = 0; i < total; i++) {
    const s = mobile ? 0.8 : 1;
    bodies.push({
      p: new THREE.Vector3(rf(mobile ? 10 : 20), rf(10), rf(20)),
      v: new THREE.Vector3(),
      r: s,
      f: ri(20, 100),
      fx: rf(mobile ? 14 : 40),
      fy: rf(10),
      fz: rf(10),
    });
  }
  const colors = Array.from({ length: solidN }, (_, i) => new THREE.Color(i < inkN ? BUBBLES.ink : BUBBLES.palette[0]));
  colors.forEach((c, i) => solids.setColorAt(i, c));
  let paletteIdx = 0;
  const target = new THREE.Color(BUBBLES.palette[0]);
  const colorTimer = setInterval(() => {
    paletteIdx = (paletteIdx + 1) % BUBBLES.palette.length;
    target.set(BUBBLES.palette[paletteIdx]);
  }, BUBBLES.colorEvery);

  // imleç: z=0 düzlemine izdüşürülmüş görünmez küre
  const pointer = { on: false, p: new THREE.Vector3(), prev: new THREE.Vector3(), v: new THREE.Vector3() };
  const ndc = new THREE.Vector3();
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = -((e.clientY - r.top) / r.height) * 2 + 1;
    silk.setMouse(x, y);
    if (x < -1 || x > 1 || y < -1 || y > 1) {
      pointer.on = false;
      return;
    }
    ndc.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    const t = -camera.position.z / ndc.z;
    pointer.p.copy(camera.position).addScaledVector(ndc, t);
    pointer.on = true;
  };
  const onLeave = () => {
    pointer.on = false;
    silk.setMouse(1, 1);
  };
  addEventListener("pointermove", onMove);
  document.addEventListener("pointerleave", onLeave);

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    silk.setSize(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const goal = new THREE.Vector3();
  const d = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const clock = new THREE.Clock();
  let elapsed = 0;

  const step = (dt: number) => {
    elapsed += dt;
    const damp = 1 / (1 + dt * BUBBLES.damping);
    for (const b of bodies) {
      // orijinal hedef formülü
      const s = b.f + 0.25 * elapsed;
      goal.set(
        Math.cos(s) + Math.sin(s) / 10 + b.fx + Math.cos((s / 10) * b.f) + (Math.sin(s) * b.f) / 10,
        Math.sin(s) + Math.cos(2 * s) / 10 + b.fy + Math.sin((s / 10) * b.f) + (Math.cos(2 * s) * b.f) / 10,
        Math.sin(s) + Math.cos(2 * s) / 10 + b.fz + Math.cos((s / 10) * b.f) + (Math.sin(3 * s) * b.f) / 4,
      );
      const mass = (4 / 3) * Math.PI * b.r ** 3;
      d.subVectors(goal, b.p).normalize().multiplyScalar(BUBBLES.impulse / mass);
      b.v.add(d).multiplyScalar(damp);
      b.p.addScaledVector(b.v, dt);
    }
    // çarpışmalar (birkaç tur): örtüşmeyi yarı yarıya çöz, yaklaşma hızını sıfırla
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          d.subVectors(b.p, a.p);
          const dist = d.length();
          const min = a.r + b.r;
          if (dist >= min || dist < 1e-6) continue;
          d.divideScalar(dist);
          const push = (min - dist) / 2;
          a.p.addScaledVector(d, -push);
          b.p.addScaledVector(d, push);
          const rel = b.v.clone().sub(a.v).dot(d);
          if (rel < 0) {
            a.v.addScaledVector(d, rel / 2);
            b.v.addScaledVector(d, -rel / 2);
          }
        }
        // imleç: kinematik küre, hareket ettikçe yanındakileri iter
        if (pointer.on) {
          d.subVectors(a.p, pointer.p);
          const dist = d.length();
          const min = a.r + BUBBLES.pointerRadius;
          if (dist < min && dist > 1e-6) {
            d.divideScalar(dist);
            a.p.addScaledVector(d, min - dist);
            a.v.addScaledVector(d, 2 + pointer.v.length() * 0.3);
          }
        }
      }
    }
  };

  const write = () => {
    for (let i = 0; i < total; i++) {
      const b = bodies[i];
      sc.setScalar(b.r);
      m4.compose(b.p, q, sc);
      if (i < solidN) solids.setMatrixAt(i, m4);
      else glass.setMatrixAt(i - solidN, m4);
    }
    solids.instanceMatrix.needsUpdate = true;
    glass.instanceMatrix.needsUpdate = true;
  };

  let acc = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    pointer.v.subVectors(pointer.p, pointer.prev).divideScalar(Math.max(dt, 1e-3));
    pointer.prev.copy(pointer.p);
    // sabit 60 Hz adım (orijinal: timeStep 1/60, interpolate)
    acc += dt;
    while (acc >= 1 / 60) {
      step(1 / 60);
      acc -= 1 / 60;
    }
    // renkli küreler hedef renge yumuşakça geçer (dampC, smoothTime 0.1)
    const k = 1 - Math.exp(-dt / 0.1);
    for (let i = inkN; i < solidN; i++) {
      colors[i].lerp(target, k);
      solids.setColorAt(i, colors[i]);
    }
    if (solids.instanceColor) solids.instanceColor.needsUpdate = true;
    write();
    silk.tick();
    renderer.render(scene, camera);
  });

  return () => {
    renderer.setAnimationLoop(null);
    clearInterval(colorTimer);
    ro.disconnect();
    removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    silk.dispose();
    geo.dispose();
    solidMat.dispose();
    glassMat.dispose();
    envTex?.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

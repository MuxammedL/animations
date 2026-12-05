// Circle Pets (referans: chande-koi.js). Tek three.js canvas, imleç hangi dairenin çekirdek
// merkezindeyse oraya taşınır, çekirdeğin dairesine kırpılır ve içindeki canlı yavaşça belirir.
//  • koi: dokulu bir şerit düzlem, kuyruğa doğru büyüyen yüzme dalgası; merkez etrafında yüzer
//  • kelebek: iki kanat gövde ekseninde çırpar (hızlı kalkış, yavaş iniş); 8 çizerek uçar
//  • kurbağa: oturur (nefes) → hedefe döner → kısa zıplar (büyür, gölge ayrılır) → konar
// Kamera tepeden bakar; yumuşak gölge altta, ışık yönünde kayık.
import * as THREE from "three";
import { butterflyCanvas, frogCanvas, koiCanvas } from "./textures";

export const PETS = {
  length: 0.55,
  orbit: 0.2,
  speed: 0.55,
  wiggle: 1,
  spinIn: 0.55,
  shadow: 0.28,
  wingspan: 0.42,
  flap: 2.6,
  fly: 0.22,
  frog: 0.3,
  hop: 0.3,
};

type Kind = "koi" | "butterfly" | "frog";
type Pet = { group: THREE.Group; update: (t: number, dt: number, show: number, A: number, size: number) => void; shadow?: { x: number; y: number; k: number; a: number }; heading?: () => number };

const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

function buildKoi(): Pet {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: tex(koiCanvas()), transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, depthWrite: false });
  const geo = new THREE.PlaneGeometry(532 / 1024, 1, 1, 64);
  geo.rotateZ(-Math.PI / 2); // görselin üstü (baş) → +X
  group.add(new THREE.Mesh(geo, mat));
  const p = geo.attributes.position as THREE.BufferAttribute;
  const base = Float32Array.from(p.array);
  // gövdenin x'teki yanal sapması: kuyruğa koşan dalga, baş neredeyse sabit
  const bend = (x: number, t: number, amp: number) => {
    const s = 0.5 - x;
    return amp * 0.06 * Math.pow(Math.max(0, s), 2) * Math.sin(s * 5.2 - t * 5);
  };
  return {
    group,
    update(t) {
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3];
        const u = Math.max(0, (0.05 - x) / 0.55); // uzun kuyruk: ek yavaş dalgalanma
        p.array[i * 3 + 1] = base[i * 3 + 1] + bend(x, t, PETS.wiggle) + PETS.wiggle * 0.035 * u * u * Math.sin(u * 3.5 - t * 3);
      }
      p.needsUpdate = true;
    },
  };
}

function buildButterfly(): Pet {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex(butterflyCanvas()), transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.75, depthWrite: false });
  const Lb = 764 / 1024;
  const half = (sd: number) => {
    const geo = new THREE.PlaneGeometry(0.5, Lb);
    geo.translate(sd > 0 ? -0.25 : 0.25, 0, 0);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, sd > 0 ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5);
    geo.rotateZ(-Math.PI / 2);
    const pivot = new THREE.Group();
    pivot.add(new THREE.Mesh(geo, mat));
    group.add(pivot);
    return { pivot, sd };
  };
  const wings = [half(1), half(-1)];
  const bodyMat = new THREE.MeshStandardMaterial({ color: "#2a2418", roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.22, 6, 12), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(-0.07, 0, 0.012);
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), bodyMat);
  head.position.set(0.055, 0, 0.014);
  group.add(head);
  return {
    group,
    update(t) {
      // hızlı kalkış, yavaş iniş
      const ph = (t * PETS.flap) % 1;
      const e = ph < 0.42 ? ph / 0.42 : 1 - (ph - 0.42) / 0.58;
      const lift = -0.12 + 1.15 * e * e * (3 - 2 * e);
      wings.forEach(({ pivot, sd }) => (pivot.rotation.x = sd * lift));
    },
  };
}

function buildFrog(): Pet {
  const group = new THREE.Group();
  const mk = (c: HTMLCanvasElement, w: number, h: number, ox: number) => {
    const geo = new THREE.PlaneGeometry(w, h);
    geo.rotateZ(-Math.PI / 2);
    geo.translate(ox, 0, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, alphaTest: 0.03, depthWrite: false }));
    group.add(m);
    return m;
  };
  // iki görselde gözler aynı noktada: jump görseli geriye kaydırılır
  const sit = mk(frogCanvas("sit"), 0.838, 1, 0);
  const jump = mk(frogCanvas("jump"), 0.906, 1.8, -0.4);
  jump.visible = false;
  const st = { x: 0, y: 0, h: 0, heading: Math.PI / 2, phase: "sit" as "sit" | "turn" | "jump", time: 0, wait: 1.2, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, aim: 0 };
  const shadow = { x: 0, y: 0, k: 1, a: 1 };
  const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const pick = (A: number) => {
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const d = A * (0.15 + Math.random() * 0.15);
      const x = st.x + Math.cos(ang) * d;
      const y = st.y + Math.sin(ang) * d;
      if (Math.hypot(x, y) < A) return { x, y };
    }
    return { x: -st.x * 0.5, y: -st.y * 0.5 };
  };
  return {
    group,
    shadow,
    heading: () => st.heading,
    update(t, dt, show, A, size) {
      if (show < 0.01) Object.assign(st, { x: 0, y: 0, h: 0, phase: "sit", time: 0, wait: 0.8 });
      st.time += dt;
      let scale = 1;
      if (st.phase === "sit") {
        scale = 1 + 0.025 * Math.sin(t * 5); // nefes
        if (st.time > st.wait) {
          st.to = pick(A);
          st.from = { x: st.x, y: st.y };
          st.aim = Math.atan2(st.to.y - st.y, st.to.x - st.x);
          st.phase = "turn";
          st.time = 0;
        }
      } else if (st.phase === "turn") {
        const d = angDiff(st.heading, st.aim);
        st.heading += d * Math.min(1, dt * 9);
        if (Math.abs(d) < 0.05 || st.time > 0.5) {
          st.phase = "jump";
          st.time = 0;
        }
      } else {
        const p = Math.min(1, st.time / 0.4);
        const e = p * p * (3 - 2 * p);
        st.x = st.from.x + (st.to.x - st.from.x) * e;
        st.y = st.from.y + (st.to.y - st.from.y) * e;
        st.h = Math.sin(Math.PI * p);
        scale = 1 + 0.1 * st.h;
        const air = p > 0.06 && p < 0.9;
        jump.visible = air;
        sit.visible = !air;
        if (p >= 1) Object.assign(st, { phase: "sit", time: 0, h: 0, wait: 0.9 + Math.random() * 1.3 });
      }
      group.position.set(st.x, st.y, 0.1 + st.h * 0.12);
      group.rotation.set(0, 0, st.heading);
      group.scale.setScalar(size * scale);
      shadow.x = st.x + (0.04 + 0.04 * st.h) * size;
      shadow.y = st.y - (0.05 + 0.05 * st.h) * size;
      shadow.k = 1 - 0.12 * st.h;
      shadow.a = 1 - 0.25 * st.h;
    },
  };
}

const BUILD: Record<Kind, () => Pet> = { koi: buildKoi, butterfly: buildButterfly, frog: buildFrog };

export function mountPets(section: HTMLElement, onPointer: (x: number, y: number, on: boolean) => void) {
  const circles = [...section.querySelectorAll<HTMLElement>("[data-pet]")].map((c) => ({ c, core: c.querySelector<HTMLElement>(".circle-pets__core")!, kind: c.dataset.pet as Kind }));
  const canvas = document.createElement("canvas");
  canvas.className = "circle-pets__gl";
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  camera.position.set(0, 0, 4.2);
  scene.add(new THREE.HemisphereLight("#ffffff", "#5d6b4f", 1.15));
  const sun = new THREE.DirectionalLight("#ffffff", 1.6);
  sun.position.set(-2, 2.2, 1.6);
  scene.add(sun);
  // yumuşak gölge: radyal gradyan elips
  const [sc, sg] = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    return [c, c.getContext("2d")!] as const;
  })();
  const grd = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,1)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  sg.fillStyle = grd;
  sg.fillRect(0, 0, 128, 128);
  const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: PETS.shadow });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.34), shadowMat);
  shadow.renderOrder = -1;
  scene.add(shadow);
  const made: Partial<Record<Kind, Pet>> = {};
  let owner: (typeof circles)[number] | null = null;
  let cur: Pet | null = null;

  const place = (o: (typeof circles)[number]) => {
    const cr = o.c.getBoundingClientRect();
    const k = o.core.getBoundingClientRect();
    const D = k.width;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    if (canvas.clientWidth !== Math.round(D)) renderer.setSize(D, D, false);
    Object.assign(canvas.style, { left: `${k.left - cr.left}px`, top: `${k.top - cr.top}px`, width: `${D}px`, height: `${D}px` });
    if (owner !== o) {
      o.c.append(canvas);
      owner = o;
      if (!made[o.kind]) {
        made[o.kind] = BUILD[o.kind]();
        scene.add(made[o.kind]!.group);
      }
      (Object.keys(made) as Kind[]).forEach((key) => (made[key]!.group.visible = key === o.kind));
      cur = made[o.kind]!;
    }
  };

  const ptr = { x: -1e4, y: -1e4, in: false };
  const onMove = (e: PointerEvent) => {
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.in = true;
    onPointer(ptr.x, ptr.y, true);
  };
  const onLeave = () => {
    ptr.in = false;
    onPointer(0, 0, false);
  };
  section.addEventListener("pointermove", onMove);
  section.addEventListener("pointerleave", onLeave);

  let raf = 0;
  let inView = false;
  let lastT = 0;
  let t = 0;
  let show = 0;
  let active: (typeof circles)[number] | null = null;
  let ang = Math.random() * Math.PI * 2;
  const Dw = 2 * 4.2 * Math.tan((13 * Math.PI) / 180); // çekirdek genişliği sahne biriminde

  const tick = (now: number) => {
    raf = 0;
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
    lastT = now;
    let hit = null;
    if (ptr.in)
      for (const o of circles) {
        const k = o.core.getBoundingClientRect();
        const kr = k.width / 2;
        if (Math.hypot(ptr.x - (k.left + kr), ptr.y - (k.top + kr)) < kr * PETS.spinIn) hit = o;
      }
    // başka daireye geçiş: eski canlı tamamen solar, sonra yenisi belirir
    if (hit && !active) active = hit;
    const on = !!hit && hit === active;
    show += ((on ? 1 : 0) - show) * (1 - Math.exp(-dt * (on ? 3 : 5)));
    if (show < 0.003 && !on) {
      show = 0;
      canvas.style.opacity = "0";
      active = hit;
    } else if (active) {
      place(active);
      canvas.style.opacity = show.toFixed(3);
      t += dt;
      const pet = cur!;
      if (active.kind === "frog") {
        const size = PETS.frog * Dw;
        pet.update(t, dt, show, PETS.hop * Dw, size);
        const fs = pet.shadow!;
        shadow.position.set(fs.x, fs.y, -0.3);
        shadow.rotation.z = pet.heading!();
        shadow.scale.set(size * 0.95 * fs.k, (size * 0.62 * fs.k) / 0.34, 1);
        shadowMat.opacity = PETS.shadow * 1.3 * fs.a;
      } else {
        shadowMat.opacity = PETS.shadow;
        let x: number, y: number, z: number, heading: number, s: number, sh: number[];
        if (active.kind === "koi") {
          ang += dt * PETS.speed;
          const R = PETS.orbit * Dw + Math.sin(t * 0.7) * 0.06;
          x = Math.cos(ang) * R;
          y = Math.sin(ang) * R;
          z = 0.08;
          heading = ang + Math.PI / 2 + Math.sin(t * 1.3) * 0.12;
          s = PETS.length * Dw;
          sh = [0.05, -0.07, 1, 0.34];
        } else {
          const A = PETS.fly * Dw;
          const px = (q: number) => Math.sin(q * 0.42) * A;
          const py = (q: number) => Math.sin(q * 0.84) * A * 0.55;
          x = px(t);
          y = py(t);
          heading = Math.atan2(py(t + 0.05) - y, px(t + 0.05) - x);
          z = 0.35 + 0.05 * Math.sin(t * PETS.flap * Math.PI * 2);
          s = PETS.wingspan * Dw;
          sh = [0.09, -0.12, 0.55, 0.45];
        }
        pet.update(t, dt, show, 0, s);
        pet.group.position.set(x, y, z);
        pet.group.rotation.set(0, 0, heading);
        pet.group.scale.setScalar(s);
        shadow.position.set(x + sh[0], y + sh[1], -0.3);
        shadow.rotation.z = heading;
        shadow.scale.set(s * sh[2], (s * sh[3]) / 0.34, 1);
      }
      renderer.render(scene, camera);
    }
    if (inView) raf = requestAnimationFrame(tick);
    else lastT = 0;
  };
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !raf) raf = requestAnimationFrame(tick);
  });
  io.observe(section);

  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    section.removeEventListener("pointermove", onMove);
    section.removeEventListener("pointerleave", onLeave);
    canvas.remove();
    renderer.dispose();
  };
}

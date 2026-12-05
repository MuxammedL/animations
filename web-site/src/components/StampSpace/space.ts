// Stamp Space: sonsuz 3D tem (pul markası) boşluğu. Referans: chande-g3.js; o da Edoardo Lunardi'nin
// Infinite Canvas'ına (MIT, github.com/edoardolunardi/infinite-canvas) dayanır.
//  - Uzay CHUNK_SIZE küplere bölünür; her küp sabit tohumla 5 tem saçar. Kamera hangi küpteyse çevresi kurulur.
//  - Kamera: sürükle (x/y), tekerlek / pinch (z), WASD + QE; hız yumuşak lerp + sönüm, fare hafif kaydırır.
//  - Uzak temler sise karışır, çok yakın olanlar (ekranı dolduran) solar; açılışta merkezden dışa yayılır.
//  - Tıklanan tem ekran konumundan ortadaki lightbox'a uçar (FLIP), kapatınca geri döner.
import * as THREE from "three";

const CHUNK_SIZE = 110;
const RENDER_DISTANCE = 2;
const FADE_MARGIN = 1;
const MAX_VELOCITY = 3.2;
const NEAR_FADE = [0.55, 0.85];
const KEY_SPEED = 0.18;
const VEL_LERP = 0.16;
const VEL_DECAY = 0.9;
const START_Z = 50;
const DEPTH = 260;
const DENSITY = 5;
const INTRO = { ms: 1200, spread: 900 };
const PERF = { r: 7, step: 22, margin: 14 }; // diş yarıçapı / adımı / kenar (730 birimlik teme göre)
const STAMP_REF = 730;

const OFFSETS: { dx: number; dy: number; dz: number }[] = [];
{
  const m = RENDER_DISTANCE + FADE_MARGIN;
  for (let dx = -m; dx <= m; dx++) for (let dy = -m; dy <= m; dy++) for (let dz = -m; dz <= m; dz++) OFFSETS.push({ dx, dy, dz });
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (seed: number) => {
  const x = Math.sin(seed * 9999) * 10000;
  return x - Math.floor(x);
};
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Beyaz kağıt + dişli kenar (destination-out delikler) + fotoğraf + yumuşak gölge. */
export function stampCanvas(img: HTMLImageElement, max: number) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const iw = Math.round(img.naturalWidth * k);
  const ih = Math.round(img.naturalHeight * k);
  const u = Math.max(iw, ih) / STAMP_REF;
  const m = Math.round(PERF.margin * u);
  const r = PERF.r * u;
  const W = iw + 2 * m;
  const H = ih + 2 * m;
  const paper = document.createElement("canvas");
  paper.width = W;
  paper.height = H;
  const pc = paper.getContext("2d")!;
  pc.fillStyle = "#fff";
  pc.fillRect(0, 0, W, H);
  pc.globalCompositeOperation = "destination-out";
  const holes = (len: number, place: (t: number) => void) => {
    const n = Math.max(3, Math.round(len / (PERF.step * u)));
    for (let i = 0; i <= n; i++) {
      pc.beginPath();
      place((i * len) / n);
      pc.fill();
    }
  };
  holes(W, (t) => {
    pc.arc(t, 0, r, 0, Math.PI * 2);
    pc.moveTo(t + r, H);
    pc.arc(t, H, r, 0, Math.PI * 2);
  });
  holes(H, (t) => {
    pc.arc(0, t, r, 0, Math.PI * 2);
    pc.moveTo(W + r, t);
    pc.arc(W, t, r, 0, Math.PI * 2);
  });
  pc.globalCompositeOperation = "source-over";
  pc.imageSmoothingQuality = "high";
  pc.drawImage(img, m, m, iw, ih);
  pc.strokeStyle = "rgba(60, 45, 30, 0.18)";
  pc.lineWidth = Math.max(1, u);
  pc.strokeRect(m, m, iw, ih);
  const sc = Math.max(W, H) / 512;
  const pad = Math.ceil(56 * sc);
  const out = document.createElement("canvas");
  out.width = W + 2 * pad;
  out.height = H + 2 * pad;
  const oc = out.getContext("2d")!;
  oc.shadowColor = "rgba(0, 0, 0, 0.2)";
  oc.shadowBlur = 50 * sc;
  oc.shadowOffsetY = 2 * sc;
  oc.drawImage(paper, pad, pad);
  return { canvas: out, pad, paper };
}

type Plane = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; x: number; y: number; z: number; size: number; sx: number; sy: number; ir: number; opacity: number; on: boolean; src: string };
type Chunk = { cx: number; cy: number; cz: number; group: THREE.Group; planes: Plane[]; dead: boolean };

export function mountSpace(stage: HTMLElement, photos: string[], floor: string, onOpen: (src: string, rect: DOMRect, paper: HTMLCanvasElement) => void) {
  const touch = matchMedia("(pointer: coarse)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.25 : 1.5));
  const canvas = renderer.domElement;
  canvas.className = "stamp-space__gl";
  stage.append(canvas);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(floor, DEPTH - 140, DEPTH + 60);
  const camera = new THREE.PerspectiveCamera(60, 1, 1, 500);
  const VIEW_TAN2 = 2 * Math.tan(THREE.MathUtils.degToRad(30));
  camera.position.set(0, 0, START_Z);
  const resize = () => {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    camera.aspect = stage.clientWidth / Math.max(1, stage.clientHeight);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const GEO = new THREE.PlaneGeometry(1, 1);
  // her fotoğraf bir kez yüklenir, bir kez tem dokusuna çevrilir; tüm küpler paylaşır
  const textures = new Map<string, Promise<{ tex: THREE.CanvasTexture; pad: number; paper: HTMLCanvasElement }>>();
  const getTex = (src: string) => {
    let p = textures.get(src);
    if (!p) {
      p = new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => {
          const s = stampCanvas(img, touch ? 360 : 512);
          const tex = new THREE.CanvasTexture(s.canvas);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          res({ tex, pad: s.pad, paper: s.paper });
        };
        img.onerror = rej;
        img.src = src;
      });
      textures.set(src, p);
    }
    return p;
  };
  const papers = new Map<string, HTMLCanvasElement>();

  const chunks = new Map<string, Chunk>();
  const grid = { cx: 0, cy: 0, cz: 0, camZ: START_Z };
  let loaded = 0;

  const buildChunk = (cx: number, cy: number, cz: number): Chunk => {
    const chunk: Chunk = { cx, cy, cz, group: new THREE.Group(), planes: [], dead: false };
    scene.add(chunk.group);
    const seed = hash(`${cx},${cy},${cz}`);
    for (let i = 0; i < DENSITY; i++) {
      const r = (n: number) => rand(seed + i * 1000 + n);
      const x = cx * CHUNK_SIZE + r(0) * CHUNK_SIZE;
      const y = cy * CHUNK_SIZE + r(1) * CHUNK_SIZE;
      const z = cz * CHUNK_SIZE + r(2) * CHUNK_SIZE;
      const size = 16 * (1 + (r(4) - 0.5) * 0.5) * 1.4;
      const src = photos[(((cx * 7 + cy * 13 + cz * 3 + i) % photos.length) + photos.length) % photos.length];
      getTex(src).then(({ tex, paper }) => {
        if (chunk.dead) return;
        papers.set(src, paper);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, alphaTest: 0.004 });
        const mesh = new THREE.Mesh(GEO, mat);
        const aspect = tex.image.width / tex.image.height;
        mesh.position.set(x, y, z);
        mesh.scale.set(size * aspect, size, 1);
        mesh.visible = false;
        chunk.group.add(mesh);
        chunk.planes.push({ mesh, x, y, z, size, sx: size * aspect, sy: size, ir: -1, opacity: 0, on: false, src });
        loaded++;
      });
    }
    return chunk;
  };
  const destroyChunk = (c: Chunk) => {
    c.dead = true;
    for (const p of c.planes) p.mesh.material.dispose();
    scene.remove(c.group);
  };
  const setChunksAround = (ux: number, uy: number, uz: number) => {
    const want = new Set<string>();
    for (const o of OFFSETS) {
      const key = `${ux + o.dx},${uy + o.dy},${uz + o.dz}`;
      want.add(key);
      if (!chunks.has(key)) chunks.set(key, buildChunk(ux + o.dx, uy + o.dy, uz + o.dz));
    }
    for (const [key, c] of chunks)
      if (!want.has(key)) {
        destroyChunk(c);
        chunks.delete(key);
      }
  };

  // açılış: temler merkezden kenara sırayla, merkez yönünden kayarak ve büyüyerek gelir
  const intro = { state: reduce ? "done" : "wait", t0: 0, mountT: performance.now(), cx: 0, cy: 0 };
  let now = performance.now();
  const introAt = (p: Plane) => {
    if (intro.state === "wait") return 0;
    if (p.ir < 0) {
      const d = Math.max(camera.position.z - p.z, 1);
      const ty = VIEW_TAN2 / 2;
      p.ir = Math.min(Math.hypot((p.x - intro.cx) / d / (ty * camera.aspect), (p.y - intro.cy) / d / ty), 1.3) / 1.3;
    }
    const raw = clamp((now - intro.t0 - p.ir * INTRO.spread) / INTRO.ms, 0, 1);
    const e = easeOutExpo(raw);
    const pull = lerp(0.45, 1, e);
    const k = lerp(0.6, 1, e);
    p.mesh.position.set(intro.cx + (p.x - intro.cx) * pull, intro.cy + (p.y - intro.cy) * pull, p.z);
    p.mesh.scale.set(p.sx * k, p.sy * k, 1);
    return raw;
  };

  let hidden: THREE.Mesh | null = null;
  const updatePlane = (c: Chunk, p: Plane) => {
    const { mesh } = p;
    if (mesh === hidden) {
      mesh.visible = false;
      return;
    }
    const dist = Math.max(Math.abs(c.cx - grid.cx), Math.abs(c.cy - grid.cy), Math.abs(c.cz - grid.cz));
    const absDepth = Math.abs(p.z - grid.camZ);
    if (absDepth > DEPTH + 50) {
      p.opacity = 0;
      p.on = false;
      mesh.visible = false;
      return;
    }
    const gridFade = dist <= RENDER_DISTANCE ? 1 : Math.max(0, 1 - (dist - RENDER_DISTANCE) / FADE_MARGIN);
    const fs = DEPTH - 120;
    const depthFade = absDepth <= fs ? 1 : Math.max(0, 1 - (absDepth - fs) / (DEPTH - fs));
    const front = grid.camZ - p.z;
    const fill = front > 1 ? p.size / (front * VIEW_TAN2) : Infinity;
    const nearFade = clamp((NEAR_FADE[1] - fill) / (NEAR_FADE[1] - NEAR_FADE[0]), 0, 1);
    const base = Math.min(gridFade, depthFade * depthFade, nearFade);
    // histerezis: tem ya tam görünür ya gizli; solma sadece geçişte
    if (base > 0.55) p.on = true;
    else if (base < 0.35) p.on = false;
    const target = p.on ? 1 : 0;
    if (intro.state !== "done") {
      const k = introAt(p);
      if (k < 1) {
        p.opacity = target * clamp(k / 0.35, 0, 1);
        mesh.material.opacity = p.opacity;
        mesh.visible = p.opacity > 0.01;
        return;
      }
    }
    p.opacity = lerp(p.opacity, target, 0.18);
    mesh.material.opacity = p.opacity > 0.99 ? 1 : p.opacity;
    mesh.visible = p.opacity > 0.01;
  };

  // kontrol
  const s = {
    vel: { x: 0, y: 0, z: 0 },
    target: { x: 0, y: 0, z: 0 },
    pos: { x: 0, y: 0, z: START_Z },
    drift: { x: 0, y: 0 },
    mouse: { x: 0, y: 0 },
    last: { x: 0, y: 0 },
    scroll: 0,
    drag: false,
    chunkKey: "",
    chunkT: 0,
    pending: null as null | { cx: number; cy: number; cz: number },
    touches: [] as Touch[],
    pinch: 0,
  };
  let press: null | { x: number; y: number; t: number } = null;
  let locked = false;
  const isTap = (x: number, y: number) => press && Math.hypot(x - press.x, y - press.y) < 6 && performance.now() - press.t < 350;
  const ac = new AbortController();
  const on = <K extends string>(t: EventTarget, type: K, fn: (e: never) => void, opt: AddEventListenerOptions = {}) => t.addEventListener(type, fn as EventListener, { ...opt, signal: ac.signal });

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const v = new THREE.Vector3();
  const openAt = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const list: THREE.Object3D[] = [];
    const byMesh = new Map<THREE.Object3D, Plane>();
    for (const c of chunks.values())
      for (const p of c.planes)
        if (p.mesh.visible && p.opacity > 0.3) {
          list.push(p.mesh);
          byMesh.set(p.mesh, p);
        }
    const hit = raycaster.intersectObjects(list, false)[0]?.object;
    const p = hit && byMesh.get(hit);
    if (!p || !papers.has(p.src)) return;
    // temin kağıt kısmının (gölge payı hariç) ekran dikdörtgeni → lightbox FLIP başlangıcı
    p.mesh.updateMatrixWorld();
    const tex = p.mesh.material.map!;
    const img = tex.image as HTMLCanvasElement;
    const paper = papers.get(p.src)!;
    const fx = paper.width / img.width / 2;
    const fy = paper.height / img.height / 2;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [a, b] of [[-fx, -fy], [fx, -fy], [fx, fy], [-fx, fy]]) {
      v.set(a, b, 0).applyMatrix4(p.mesh.matrixWorld).project(camera);
      const sx = r.left + ((v.x + 1) / 2) * r.width;
      const sy = r.top + ((1 - v.y) / 2) * r.height;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    hidden = p.mesh;
    locked = true;
    onOpen(p.src, new DOMRect(x0, y0, x1 - x0, y1 - y0), paper);
  };

  on(canvas, "mousedown", (e: MouseEvent) => {
    press = { x: e.clientX, y: e.clientY, t: performance.now() };
    s.drag = true;
    s.last = { x: e.clientX, y: e.clientY };
    canvas.style.cursor = "grabbing";
  });
  on(window, "mouseup", (e: MouseEvent) => {
    if (s.drag && !locked && isTap(e.clientX, e.clientY)) openAt(e.clientX, e.clientY);
    press = null;
    s.drag = false;
    canvas.style.cursor = "grab";
  });
  on(canvas, "mouseleave", () => {
    s.mouse = { x: 0, y: 0 };
    s.drag = false;
  });
  on(window, "mousemove", (e: MouseEvent) => {
    if (locked) return;
    const r = stage.getBoundingClientRect();
    s.mouse = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 };
    if (s.drag) {
      s.target.x -= (e.clientX - s.last.x) * 0.025;
      s.target.y += (e.clientY - s.last.y) * 0.025;
      s.last = { x: e.clientX, y: e.clientY };
    }
  });
  on(
    canvas,
    "wheel",
    (e: WheelEvent) => {
      e.preventDefault();
      if (!locked) s.scroll += e.deltaY * 0.006;
    },
    { passive: false },
  );
  const tDist = (t: Touch[]) => (t.length < 2 ? 0 : Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY));
  on(
    canvas,
    "touchstart",
    (e: TouchEvent) => {
      e.preventDefault();
      press = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null;
      s.touches = [...e.touches];
      s.pinch = tDist(s.touches);
    },
    { passive: false },
  );
  on(
    canvas,
    "touchmove",
    (e: TouchEvent) => {
      e.preventDefault();
      const t = [...e.touches];
      if (t.length === 1 && s.touches.length >= 1) {
        s.target.x -= (t[0].clientX - s.touches[0].clientX) * 0.02;
        s.target.y += (t[0].clientY - s.touches[0].clientY) * 0.02;
      } else if (t.length === 2 && s.pinch > 0) {
        const d = tDist(t);
        s.scroll += (s.pinch - d) * 0.006;
        s.pinch = d;
      }
      s.touches = t;
    },
    { passive: false },
  );
  on(canvas, "touchend", (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (e.touches.length === 0 && t && !locked && isTap(t.clientX, t.clientY)) openAt(t.clientX, t.clientY);
    if (e.touches.length === 0) press = null;
    s.touches = [...e.touches];
    s.pinch = tDist(s.touches);
  });
  const keys = new Set<string>();
  const KEYMAP: Record<string, string> = { w: "f", arrowup: "f", s: "b", arrowdown: "b", a: "l", arrowleft: "l", d: "r", arrowright: "r", e: "u", q: "d" };
  on(window, "keydown", (e: KeyboardEvent) => {
    const k = KEYMAP[e.key.toLowerCase()];
    if (k && !locked) {
      keys.add(k);
      if (e.key.startsWith("Arrow")) e.preventDefault();
    }
  });
  on(window, "keyup", (e: KeyboardEvent) => {
    const k = KEYMAP[e.key.toLowerCase()];
    if (k) keys.delete(k);
  });
  on(window, "blur", () => keys.clear());

  setChunksAround(0, 0, 0);
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    now = performance.now();
    if (keys.has("f")) s.target.z -= KEY_SPEED;
    if (keys.has("b")) s.target.z += KEY_SPEED;
    if (keys.has("l")) s.target.x -= KEY_SPEED;
    if (keys.has("r")) s.target.x += KEY_SPEED;
    if (keys.has("d")) s.target.y -= KEY_SPEED;
    if (keys.has("u")) s.target.y += KEY_SPEED;
    const zooming = Math.abs(s.vel.z) > 0.05;
    const drift = 8 * clamp(s.pos.z / 50, 0.3, 2);
    if (!s.drag) {
      s.drift.x = lerp(s.drift.x, touch ? 0 : s.mouse.x * drift, zooming ? 0.2 : 0.12);
      s.drift.y = lerp(s.drift.y, touch ? 0 : s.mouse.y * drift, zooming ? 0.2 : 0.12);
    }
    s.target.z += s.scroll;
    s.scroll *= 0.8;
    for (const a of ["x", "y", "z"] as const) {
      s.target[a] = clamp(s.target[a], -MAX_VELOCITY, MAX_VELOCITY);
      s.vel[a] = lerp(s.vel[a], s.target[a], VEL_LERP);
      s.pos[a] += s.vel[a];
      s.target[a] *= VEL_DECAY;
    }
    camera.position.set(s.pos.x + s.drift.x, s.pos.y + s.drift.y, s.pos.z);
    const cx = Math.floor(s.pos.x / CHUNK_SIZE);
    const cy = Math.floor(s.pos.y / CHUNK_SIZE);
    const cz = Math.floor(s.pos.z / CHUNK_SIZE);
    Object.assign(grid, { cx, cy, cz, camZ: s.pos.z });
    const key = `${cx},${cy},${cz}`;
    if (key !== s.chunkKey) {
      s.pending = { cx, cy, cz };
      s.chunkKey = key;
    }
    // hızlı uçarken küp yeniden kurulumunu seyrelt
    const throttle = Math.abs(s.vel.z) > 1 ? 500 : zooming ? 400 : 100;
    if (s.pending && now - s.chunkT >= throttle) {
      setChunksAround(s.pending.cx, s.pending.cy, s.pending.cz);
      s.pending = null;
      s.chunkT = now;
    }
    if (intro.state === "wait" && (loaded >= 12 || now - intro.mountT > 1000)) Object.assign(intro, { state: "run", t0: now, cx: camera.position.x, cy: camera.position.y });
    else if (intro.state === "run" && now - intro.t0 > INTRO.spread + INTRO.ms + 60) {
      intro.state = "done";
      for (const c of chunks.values())
        for (const p of c.planes) {
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.scale.set(p.sx, p.sy, 1);
        }
    }
    for (const c of chunks.values()) for (const p of c.planes) updatePlane(c, p);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);

  return {
    /** lightbox kapandı: gizlenen temi geri göster, kontrolü aç */
    release() {
      hidden = null;
      locked = false;
    },
    destroy() {
      cancelAnimationFrame(raf);
      ac.abort();
      ro.disconnect();
      for (const c of chunks.values()) destroyChunk(c);
      textures.forEach((p) => p.then((t) => t.tex.dispose()).catch(() => {}));
      GEO.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

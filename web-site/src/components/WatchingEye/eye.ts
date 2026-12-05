// Referans: chande-eye.js. Bir kutuya SVG göz kurar ve canlandırır:
// göz kapalı başlar; kutunun üstü ekranın `at` noktasına gelince açılır (kapak ortadan
// ayrılır, hafif sekerek), bir kez sola - sağa - ortaya bakar, sonra İMLECİ TAKİP eder ve
// rastgele kırpar (bazen iki kez). İmleç ~2.5 sn durursa göz yeniden etrafa bakmaya döner.
// İmleç gözün üstündeyken göz sürekli kırpar. Ekran dışındayken durur.

export const EYE_CONFIG = {
  at: 0.7, // açılma noktası (0 = ekran üstü, 1 = ekran altı)
  look: 0.42, // ne kadar uzağa bakar (göz genişliğinin yarısına oranla)
  sclera: "#f8e7bf",
  pupil: "#151611",
  idle: 2500, // imleç bu kadar ms durursa etrafa bakmaya döner
};

// Koordinatlar: 70 × 42 birimlik kutu
const W = 70;
const H = 42;
const CX = 34.2;
const CY = 21.1;
const RX = 28.9; // akın yarı genişliği
const RY = 15.3;
const PR = 12.4; // göz bebeği yarıçapı
const ALMOND = `M${CX - RX} ${CY} Q${CX} ${CY - 2 * RY} ${CX + RX} ${CY} Q${CX} ${CY + 2 * RY} ${CX - RX} ${CY} Z`;

export function mountEye(box: HTMLElement) {
  const id = `eyeclip${Math.random().toString(36).slice(2, 7)}`;
  box.insertAdjacentHTML(
    "beforeend",
    `<svg class="watching-eye__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"
          style="position:absolute; inset:0; width:100%; height:100%; overflow:visible">
      <defs><clipPath id="${id}"><path d="${ALMOND}"/></clipPath></defs>
      <g class="watching-eye__lid" style="transform-box:view-box; transform-origin:${CX}px ${CY}px">
        <path d="${ALMOND}" fill="${EYE_CONFIG.sclera}"/>
        <g clip-path="url(#${id})"><circle cx="${CX}" cy="${CY}" r="${PR}" fill="${EYE_CONFIG.pupil}"/></g>
      </g>
    </svg>`,
  );
  const svg = box.querySelector<SVGSVGElement>(".watching-eye__svg")!;
  const lid = svg.querySelector<SVGGElement>(".watching-eye__lid")!;
  const pupil = svg.querySelector<SVGCircleElement>("circle")!;

  let on = true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => svg.remove();

  lid.style.transform = "scaleY(0.04)";
  lid.style.opacity = "0";

  let opened = false;
  let inView = false;
  let anims: Animation[] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const wait = (ms: number) =>
    new Promise<void>((r) => {
      const t = setTimeout(() => {
        timers.delete(t);
        r();
      }, ms);
      timers.add(t);
    });
  const play = (el: Element, kf: Keyframe[], opt: KeyframeAnimationOptions) => {
    const a = el.animate(kf, { fill: "forwards", ...opt });
    anims.push(a);
    return a.finished
      .catch(() => {})
      .then(() => {
        if (opt.fill === "none") anims = anims.filter((x) => x !== a);
      });
  };

  const dx = RX * EYE_CONFIG.look;
  let px = 0;
  let py = 0;

  const blink = () =>
    play(lid, [{ transform: "scaleY(1)" }, { transform: "scaleY(0.06)", offset: 0.45 }, { transform: "scaleY(1)" }], {
      duration: 260,
      easing: "ease-in-out",
      fill: "none",
    });

  // Göz bebeğini kaydırır; bitince son konumu style'a yazıp animasyonu siler
  const lookTo = (x: number, y: number, ms = 420) => {
    const a = pupil.animate([{ transform: `translate(${x}px, ${y}px)` }], { duration: ms, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
    anims.push(a);
    return a.finished
      .then(() => {
        a.commitStyles();
        a.cancel();
        px = x;
        py = y;
      })
      .catch(() => {})
      .finally(() => (anims = anims.filter((v) => v !== a)));
  };
  const pupilAnims = () => anims.filter((a) => (a.effect as KeyframeEffect | null)?.target === pupil);

  let following = false;
  let mx: number | null = null;
  let my: number | null = null;
  let raf = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let idling = false;
  let idleId = 0;
  let fluttering = false;
  let blinkId = 0;

  async function intro() {
    await lookTo(-dx, -1.5);
    await wait(650);
    await lookTo(dx, 1);
    await wait(700);
    await lookTo(0, 0, 350);
    pupilAnims().forEach((a) => a.cancel());
    following = true;
    follow();
    blinks();
    armIdle();
  }

  async function idleLoop() {
    const id = ++idleId;
    const ok = () => idling && id === idleId && on && inView;
    while (ok()) {
      await lookTo(-dx, -1.5);
      if (!ok()) break;
      await wait(650);
      if (!ok()) break;
      await lookTo(dx, 1);
      if (!ok()) break;
      await wait(700);
      if (!ok()) break;
      await lookTo(0, 0, 350);
      if (!ok()) break;
      await wait(900);
    }
  }
  const goIdle = () => {
    if (!following || idling) return;
    idling = true;
    cancelAnimationFrame(raf);
    raf = 0;
    idleLoop();
  };
  const armIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(goIdle, EYE_CONFIG.idle);
  };

  async function flutter() {
    fluttering = true;
    while (fluttering && on && inView) {
      await blink();
      await wait(70 + Math.random() * 90);
    }
  }

  function follow() {
    if (raf || !following || idling || !inView || !on) return;
    raf = requestAnimationFrame(step);
  }
  // İmlece doğru bak: yön göz merkezinden imlece, uzaklık arttıkça kenara yaklaşır
  function step() {
    raf = 0;
    if (!following || idling || !inView || !on) return;
    let gx = 0;
    let gy = 0;
    if (mx !== null && my !== null) {
      const r = box.getBoundingClientRect();
      const vx = mx - (r.left + (CX / W) * r.width);
      const vy = my - (r.top + (CY / H) * r.height);
      const d = Math.hypot(vx, vy) || 1;
      const k = Math.min(1, d / (innerWidth * 0.35));
      gx = (vx / d) * k * dx;
      gy = (vy / d) * k * RY * 0.35;
    }
    px += (gx - px) * 0.18;
    py += (gy - py) * 0.18;
    pupil.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
    if (Math.abs(gx - px) + Math.abs(gy - py) > 0.02) raf = requestAnimationFrame(step);
  }

  async function blinks() {
    const id = ++blinkId;
    while (on && inView && id === blinkId) {
      await wait(2500 + Math.random() * 3000);
      if (!on || !inView || id !== blinkId) break;
      await blink();
      if (Math.random() < 0.25) await blink(); // ara sıra çift kırpma
    }
  }

  const onMove = (e: PointerEvent) => {
    mx = e.clientX;
    my = e.clientY;
    if (idling) {
      // etrafa bakarken imleç oynadı: bebeğin o anki yerini alıp takibe dön
      idling = false;
      idleId++;
      const m = new DOMMatrix(getComputedStyle(pupil).transform);
      px = m.e;
      py = m.f;
      pupil.style.transform = `translate(${px}px, ${py}px)`;
      pupilAnims().forEach((a) => a.cancel());
      anims = anims.filter((a) => (a.effect as KeyframeEffect | null)?.target !== pupil);
    }
    if (following) armIdle();
    follow();
    const r = box.getBoundingClientRect();
    const over = mx > r.left && mx < r.right && my > r.top && my < r.bottom;
    if (over && !fluttering && opened) flutter();
    fluttering = over && opened;
  };
  addEventListener("pointermove", onMove, { passive: true });

  async function open() {
    opened = true;
    lid.style.opacity = "";
    await play(
      lid,
      [
        { transform: "scaleY(0.04)", opacity: 0 },
        { transform: "scaleY(0.04)", opacity: 1, offset: 0.12 },
        { transform: "scaleY(1.08)", offset: 0.7 },
        { transform: "scaleY(1)", opacity: 1 },
      ],
      { duration: 650, easing: "cubic-bezier(.3,.7,.3,1)" },
    );
    await wait(250);
    await blink();
    intro();
  }

  const check = () => {
    const r = box.getBoundingClientRect();
    const was = inView;
    inView = r.bottom > 0 && r.top < innerHeight;
    if (!opened && r.top < innerHeight * EYE_CONFIG.at && r.bottom > 0) open();
    else if (following && inView && !was) {
      if (idling) idleLoop();
      else follow();
      blinks();
    }
  };
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check, { passive: true });
  check();

  return () => {
    on = false;
    removeEventListener("pointermove", onMove);
    removeEventListener("scroll", check);
    removeEventListener("resize", check);
    cancelAnimationFrame(raf);
    clearTimeout(idleTimer);
    timers.forEach(clearTimeout);
    anims.forEach((a) => a.cancel());
    svg.remove();
  };
}

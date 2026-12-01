import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./LandingReveal.css";
import { LOGO_PATHS, LOGO_VIEWBOX } from "./logoPaths";
import { fragmentShader, vertexShader } from "./shaders";

gsap.registerPlugin(SplitText, CustomEase, ScrollTrigger);
CustomEase.create("hop", "0.75, 0, 0.075, 1");

const config = {
  planeCount: 12,
  planeWidth: 350,
  planeHeight: 325,
  planeGap: 10,
  cameraDistance: 600,
  entryStopFromTop: 0.25,
  highlightExpand: 0.25,
  highlightEdge: 0.1,
  bumpOffsetY: -0.15,
  bumpRadius: 0.5,
  bumpFullSpeed: 2200,
  bumpMaxHeight: 250,
  bumpSmoothing: 0.075,
};

type StripPlane = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

function getLoaderSteps() {
  const stepCount = gsap.utils.random(4, 5, 1);
  const steps = Array.from({ length: stepCount - 1 }, () =>
    gsap.utils.random(5, 95, 1),
  ).sort((a, b) => a - b);

  return [...steps, 100];
}

export default function LandingReveal() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const navbarRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLParagraphElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const hero = heroRef.current!;
    const canvas = canvasRef.current!;
    const header = headerRef.current!;
    const navbar = navbarRef.current!;
    const counterText = counterRef.current!;
    const logoLetters = logoRef.current!.querySelectorAll("path");

    let cancelled = false;
    const splits: SplitText[] = [];

    // ---------- three.js ----------
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 1, 2000);
    camera.position.z = config.cameraDistance;

    const strip = new THREE.Group();
    strip.visible = false;
    scene.add(strip);

    const sharedUniforms = {
      uBumpOffsetY: { value: 0 },
      uBumpRadius: { value: 0 },
      uBumpHeight: { value: 0 },
      uMaxWidthScale: { value: 1 + config.highlightExpand },
    };

    const planeGeometry = new THREE.PlaneGeometry(
      config.planeWidth,
      config.planeHeight,
      32,
      32,
    );

    const textureLoader = new THREE.TextureLoader();

    function getCoverScale(imageAspect: number) {
      const planeAspect =
        (config.planeWidth * (1 + config.highlightExpand)) /
        config.planeHeight;

      return planeAspect > imageAspect
        ? new THREE.Vector2(1, imageAspect / planeAspect)
        : new THREE.Vector2(planeAspect / imageAspect, 1);
    }

    function createPlane(index: number): StripPlane {
      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          ...sharedUniforms,
          uTexture: { value: null as THREE.Texture | null },
          uCoverScale: { value: new THREE.Vector2(1, 1) },
          uWidthScale: { value: 1 },
          uSaturation: { value: 0 },
        },
      });

      textureLoader.load(`/img${index + 1}.jpg`, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        material.uniforms.uTexture.value = texture;
        material.uniforms.uCoverScale.value = getCoverScale(
          texture.image.width / texture.image.height,
        );
      });

      const plane = new THREE.Mesh(planeGeometry, material);
      plane.position.y = -index * (config.planeHeight + config.planeGap);

      return plane;
    }

    for (let i = 0; i < config.planeCount; i++) {
      strip.add(createPlane(i));
    }

    const stripProgress = { entry: 0, travel: 0 };

    const layout = {
      startY: 0,
      entryDistance: 0,
      travelDistance: 0,
      highlightStartY: 0,
      highlightPeakY: 0,
      highlightEndY: 0,
    };

    function updateLayout() {
      const width = hero.clientWidth;
      const height = hero.clientHeight;

      renderer.setSize(width, height);

      camera.aspect = width / height;
      camera.fov =
        2 * Math.atan(height / 2 / config.cameraDistance) * (180 / Math.PI);
      camera.updateProjectionMatrix();

      const halfPlane = config.planeHeight / 2;
      const planeStep = config.planeHeight + config.planeGap;
      const stripBottomY = -(config.planeCount - 1) * planeStep - halfPlane;
      // stop when the last plane sits fully visible at the highlight position
      const endY = -height / 2 + height * config.highlightEdge - stripBottomY;

      layout.startY = -height / 2 - halfPlane;
      layout.entryDistance = height * (1 - config.entryStopFromTop);
      layout.travelDistance = endY - layout.startY - layout.entryDistance;

      const highlightEdge = height * config.highlightEdge;

      layout.highlightStartY = -height / 2 - halfPlane;
      layout.highlightPeakY = -height / 2 + highlightEdge + halfPlane;
      layout.highlightEndY = height / 2 - highlightEdge - halfPlane;

      sharedUniforms.uBumpOffsetY.value = height * config.bumpOffsetY;
      sharedUniforms.uBumpRadius.value = height * config.bumpRadius;
    }

    updateLayout();
    window.addEventListener("resize", updateLayout);

    let previousStripOffset = 0;
    let bumpHeight = 0;

    function updateBump(stripOffset: number, deltaTime: number) {
      const seconds = deltaTime / 1000;
      const stripSpeed =
        seconds > 0
          ? Math.abs(stripOffset - previousStripOffset) / seconds
          : 0;
      previousStripOffset = stripOffset;

      const targetHeight =
        config.bumpMaxHeight * Math.min(stripSpeed / config.bumpFullSpeed, 1);

      bumpHeight += (targetHeight - bumpHeight) * config.bumpSmoothing;
      sharedUniforms.uBumpHeight.value = bumpHeight;
    }

    function updateHighlights() {
      (strip.children as StripPlane[]).forEach((plane) => {
        const planeY = strip.position.y + plane.position.y;

        const grow = THREE.MathUtils.smoothstep(
          planeY,
          layout.highlightStartY,
          layout.highlightPeakY,
        );
        const shrink = THREE.MathUtils.smoothstep(
          planeY,
          layout.highlightPeakY,
          layout.highlightEndY,
        );
        const highlight = grow * (1 - shrink);

        plane.scale.x = 1 + config.highlightExpand * highlight;
        plane.material.uniforms.uWidthScale.value = plane.scale.x;
        plane.material.uniforms.uSaturation.value = highlight;
      });
    }

    // ---------- scroll + render loop ----------
    const loop = { target: 0, value: 0 }; // scroll progress, smoothed
    let loopActive = false; // scroll only moves the strip after the intro

    const previousScrollRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.body.style.overflow = "hidden"; // locked from the very start

    const tick = (_time: number, deltaTime: number) => {
      loop.value +=
        (loop.target - loop.value) * (1 - Math.exp(-deltaTime / 120));
      stripProgress.travel = gsap.utils.clamp(0, 1, loop.value);

      const stripOffset =
        stripProgress.entry * layout.entryDistance +
        stripProgress.travel * layout.travelDistance;

      strip.position.y = layout.startY + stripOffset;

      updateBump(stripOffset, deltaTime);
      updateHighlights();

      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);

    // ---------- intro timeline ----------
    const loader = { progress: 0 };

    function renderLoaderProgress() {
      counterText.textContent = `${Math.round(loader.progress)}%`;
      navbar.style.setProperty("--progress", `${loader.progress}%`);
    }

    gsap.set(header, { y: hero.clientHeight - header.offsetHeight });
    gsap.set(logoLetters, { y: "125%" });
    renderLoaderProgress();

    let timeline: gsap.core.Timeline | undefined;
    let scrollTrigger: ScrollTrigger | undefined;

    (async () => {
      await document.fonts.ready;
      if (cancelled) return;

      const navSplit = SplitText.create(hero.querySelectorAll(".nav-items p"), {
        type: "words",
        mask: "words",
        wordsClass: "word",
      });
      splits.push(navSplit);

      const copySplits = gsap.utils
        .toArray<HTMLElement>(
          hero.querySelectorAll(".mail p, .info p, .copyright p"),
        )
        .map((paragraph) => {
          const split = SplitText.create(paragraph, {
            type: "lines",
            mask: "lines",
            linesClass: "line",
          });
          splits.push(split);
          return split;
        });

      gsap.set(navSplit.words, { y: "100%" });
      copySplits.forEach((split) => gsap.set(split.lines, { y: "100%" }));

      const tl = gsap.timeline({
        delay: 0.5,
        onComplete: () => {
          document.body.style.overflow = "";
          ScrollTrigger.refresh();
          window.scrollTo(0, 0);
          loop.target = loop.value = 0;
          loopActive = true;
          ScrollTrigger.update();
        },
      });
      timeline = tl;

      getLoaderSteps().forEach((step) => {
        tl.to(
          loader,
          {
            progress: step,
            duration: 1,
            ease: "hop",
            onUpdate: renderLoaderProgress,
          },
          "+=0.25",
        );
      });

      tl.call(() => {
        const counterSplit = SplitText.create(counterText, {
          type: "words",
          mask: "words",
          wordsClass: "word",
        });
        splits.push(counterSplit);

        gsap.to(counterSplit.words, {
          y: "-100%",
          duration: 0.75,
          ease: "power3.out",
          delay: 0.25,
        });
      });

      tl.to(
        navSplit.words,
        { y: "0%", duration: 0.75, ease: "power3.out", stagger: 0.1 },
        "<0.5",
      );

      tl.to(
        logoLetters,
        { y: "0%", duration: 1, ease: "power3.out", stagger: 0.1 },
        "<",
      );

      tl.call(() => {
        strip.visible = true;
      });

      tl.to(stripProgress, { entry: 1, duration: 2, ease: "hop" });

      tl.to(header, { y: 0, duration: 3.5, ease: "hop" }, "<0.75");

      tl.addLabel("siteCopy", "<1.5");

      copySplits.forEach((split) => {
        tl.to(
          split.lines,
          { y: "0%", duration: 1, ease: "power3.out", stagger: 0.1 },
          "siteCopy",
        );
      });

      // Strip travel follows scroll progress (smoothed in the ticker)
      scrollTrigger = ScrollTrigger.create({
        trigger: hero,
        start: "top top",
        end: "+=500%",
        pin: true,
        onUpdate: (self) => {
          if (loopActive) loop.target = self.progress;
        },
      });
    })();

    // ---------- cleanup ----------
    return () => {
      cancelled = true;
      window.removeEventListener("resize", updateLayout);
      gsap.ticker.remove(tick);
      timeline?.kill();
      scrollTrigger?.kill(true);
      splits.forEach((split) => split.revert());
      gsap.set([header, logoLetters], { clearProps: "transform" });

      document.body.style.overflow = "";
      history.scrollRestoration = previousScrollRestoration;

      (strip.children as StripPlane[]).forEach((plane) => {
        plane.material.uniforms.uTexture.value?.dispose();
        plane.material.dispose();
      });
      planeGeometry.dispose();
      renderer.dispose();
    };
  }, []);

  // Dış <div>: GSAP pin bölümü kendi sarmalayıcısına alır; React'in sileceği
  // düğüm bu sabit kapsayıcı olsun ki sayfa değişiminde removeChild patlamasın.
  return (
    <div>
    <section ref={heroRef} className="landing-reveal">
      <canvas ref={canvasRef} className="webgl" />

      <div ref={headerRef} className="header">
        <div className="logo">
          <svg
            ref={logoRef}
            width="8650"
            height="699"
            viewBox={LOGO_VIEWBOX}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {LOGO_PATHS.map((d, i) => (
              <path key={i} d={d} fill="white" />
            ))}
          </svg>
        </div>

        <div ref={navbarRef} className="navbar">
          <div className="counter">
            <p ref={counterRef}>100</p>
          </div>

          <div className="nav-items">
            <p>Visual Craft Studio</p>
          </div>

          <div className="nav-items">
            <p>Work</p>
            <p>About</p>
          </div>

          <div className="nav-items">
            <p>Contact</p>
          </div>
        </div>
      </div>

      <div className="site-copy">
        <div className="mail">
          <p>contact@csmc.com</p>
        </div>

        <div className="info">
          <p>
            CSMC is a small studio crafting identities, interfaces, and moving
            images. We work closely with founders and teams who care about how
            things look and feel.
          </p>
        </div>

        <div className="copyright">
          <p>Art of Code © 2026</p>
        </div>
      </div>
    </section>
    </div>
  );
}

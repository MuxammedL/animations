/*
 * Paper Reveal
 * Mektup html2canvas ile görüntüye çevrilir ve three.js'te üçe katlanmış bir kâğıda dönüşür.
 * Scroll'da kâğıt iki adımda açılır: önce orta, sonra alt kısım kameraya doğru açılır.
 * Katlar ve kâğıt dokusu GLSL'de (shaders.ts).
 * html2canvas-pro: Tailwind v4'ün oklch renklerini okuyabildiği için düz html2canvas yerine.
 * Lenis uygulama genelinde src/lenis.ts'te kurulu.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import html2canvas from "html2canvas-pro";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { vertexShader, frontFragmentShader, backFragmentShader } from "./shaders";
import "./PaperReveal.css";

gsap.registerPlugin(ScrollTrigger);

const LAYER_GAP = 1;
const BACK_BLEED = 2;
// Eksi: katlar kameraya doğru açılır (artı olunca kâğıdın içinden geçiyordu)
const FOLDED_ANGLE = -Math.PI;
const UNFOLD_DURATION = 0.75;
const UNFOLD_EASE = "power2.inOut";
const STEP_LABELS = ["folded", "firstOpen", "open"];
const FIRST_FOLD_AT = 0;
const SECOND_FOLD_AT = 0.2;

export default function PaperReveal() {
  const spotlightRef = useRef<HTMLElement>(null);
  const letterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const spotlightEl = spotlightRef.current;
    const letterEl = letterRef.current;
    if (!spotlightEl || !letterEl) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const dpr = Math.min(window.devicePixelRatio, 2);

      await document.fonts.ready;
      if (cancelled) return;

      const snapshot = await html2canvas(letterEl, {
        scale: dpr,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      if (cancelled) return;

      const letterRect = letterEl.getBoundingClientRect();
      const spotlightRect = spotlightEl.getBoundingClientRect();
      const letterWidth = letterRect.width;
      const letterHeight = letterRect.height;
      const viewWidth = spotlightRect.width;
      const viewHeight = spotlightRect.height;

      letterEl.style.visibility = "hidden";

      const scene = new THREE.Scene();

      const cameraDistance = letterHeight * 1.5;
      const cameraNear = cameraDistance * 0.3;
      const cameraFar = cameraDistance * 2;
      const spotlightCenterY = spotlightRect.top + window.scrollY + viewHeight / 2;

      const camera = new THREE.PerspectiveCamera();

      const updateCamera = () => {
        const viewportCenterY = window.scrollY + window.innerHeight / 2;
        const eyeY = THREE.MathUtils.clamp(spotlightCenterY - viewportCenterY, -viewHeight / 2, viewHeight / 2);

        camera.position.set(0, eyeY, cameraDistance);

        const frustumScale = cameraNear / cameraDistance;
        camera.projectionMatrix.makePerspective(
          (-viewWidth / 2) * frustumScale,
          (viewWidth / 2) * frustumScale,
          (viewHeight / 2 - eyeY) * frustumScale,
          (-viewHeight / 2 - eyeY) * frustumScale,
          cameraNear,
          cameraFar,
        );
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      };

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(dpr);
      renderer.setSize(viewWidth, viewHeight);
      renderer.domElement.classList.add("letter-canvas");

      Object.assign(renderer.domElement.style, {
        position: "absolute",
        top: "0",
        left: "0",
        pointerEvents: "none",
      });

      spotlightEl.appendChild(renderer.domElement);

      const letterTexture = new THREE.CanvasTexture(snapshot);
      letterTexture.minFilter = THREE.LinearMipmapLinearFilter;
      letterTexture.magFilter = THREE.LinearFilter;
      letterTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const frontMaterial = new THREE.ShaderMaterial({
        side: THREE.FrontSide,
        uniforms: { uTexture: { value: letterTexture } },
        vertexShader,
        fragmentShader: frontFragmentShader,
      });

      const backMaterial = new THREE.ShaderMaterial({
        side: THREE.FrontSide,
        vertexShader,
        fragmentShader: backFragmentShader,
      });

      const panelHeight = letterHeight / 3;

      const backGeometry = new THREE.PlaneGeometry(letterWidth + BACK_BLEED * 2, panelHeight + BACK_BLEED * 2);
      const frontGeometries: THREE.PlaneGeometry[] = [];

      const createPanel = (index: number) => {
        const frontGeometry = new THREE.PlaneGeometry(letterWidth, panelHeight);
        frontGeometries.push(frontGeometry);
        const uvs = frontGeometry.attributes.uv;
        const vMin = 1 - (index + 1) / 3;

        for (let i = 0; i < uvs.count; i++) {
          uvs.setY(i, vMin + uvs.getY(i) / 3);
        }

        const frontMesh = new THREE.Mesh(frontGeometry, frontMaterial);
        const backMesh = new THREE.Mesh(backGeometry, backMaterial);
        backMesh.rotation.y = Math.PI;

        const panel = new THREE.Group();
        panel.add(frontMesh, backMesh);
        return panel;
      };

      const paper = new THREE.Group();
      paper.position.set(
        letterRect.left + letterWidth / 2 - (spotlightRect.left + viewWidth / 2),
        spotlightRect.top + viewHeight / 2 - (letterRect.top + letterHeight / 2),
        0,
      );
      scene.add(paper);

      const topPanel = createPanel(0);
      topPanel.position.y = letterHeight / 2 - panelHeight / 2;
      paper.add(topPanel);

      const topFold = new THREE.Group();
      topFold.position.y = letterHeight / 2 - panelHeight;
      paper.add(topFold);

      const middlePanel = createPanel(1);
      middlePanel.position.y = -panelHeight / 2;
      topFold.add(middlePanel);

      const bottomFold = new THREE.Group();
      bottomFold.position.y = -panelHeight;
      topFold.add(bottomFold);

      const bottomPanel = createPanel(2);
      bottomPanel.position.y = -panelHeight / 2;
      bottomFold.add(bottomPanel);

      topFold.rotation.x = FOLDED_ANGLE;
      bottomFold.rotation.x = FOLDED_ANGLE;

      const updateLayering = () => {
        const topFoldAmount = topFold.rotation.x / FOLDED_ANGLE;
        const bottomFoldAmount = bottomFold.rotation.x / FOLDED_ANGLE;

        middlePanel.position.z = -LAYER_GAP * 2 * topFoldAmount;
        bottomFold.position.z = -LAYER_GAP * 2 * topFoldAmount;
        bottomPanel.position.z = -LAYER_GAP * bottomFoldAmount;
      };

      const unfoldTimeline = gsap
        .timeline({ paused: true })
        .addLabel("folded")
        .to(topFold.rotation, { x: 0, duration: UNFOLD_DURATION, ease: UNFOLD_EASE })
        .addLabel("firstOpen")
        .to(bottomFold.rotation, { x: 0, duration: UNFOLD_DURATION, ease: UNFOLD_EASE })
        .addLabel("open");

      let currentStep = 0;
      let currentTween: gsap.core.Tween | null = null;

      const onScrollProgress = (progress: number) => {
        const step = progress > SECOND_FOLD_AT ? 2 : progress > FIRST_FOLD_AT ? 1 : 0;

        if (step === currentStep) return;
        currentStep = step;

        currentTween?.kill();
        currentTween = unfoldTimeline.tweenTo(STEP_LABELS[step]);
      };

      const scrollTrigger = ScrollTrigger.create({
        trigger: spotlightEl,
        start: "top top",
        end: "75% top",
        onUpdate: (self) => onScrollProgress(self.progress),
      });

      onScrollProgress(scrollTrigger.progress);

      const render = () => {
        updateCamera();
        updateLayering();
        renderer.render(scene, camera);
      };

      gsap.ticker.add(render);

      cleanup = () => {
        gsap.ticker.remove(render);
        scrollTrigger.kill();
        currentTween?.kill();
        unfoldTimeline.kill();
        frontGeometries.forEach((g) => g.dispose());
        backGeometry.dispose();
        frontMaterial.dispose();
        backMaterial.dispose();
        letterTexture.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        letterEl.style.visibility = "";
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div className="paper-reveal">
      <section className="intro">
        <h1>A Note Awaits</h1>
      </section>

      <section className="spotlight" ref={spotlightRef}>
        <div className="letter" ref={letterRef}>
          <h3>You just scrolled into a piece of paper.</h3>

          <h3>
            Not a real one obviously. But the folds are real, the grain is real, and the creases were written by hand
            in GLSL. At Codegrid I spend an unreasonable amount of time on details like that. The kind of details
            nobody notices until they are missing.
          </h3>

          <h3>That is sort of the whole point.</h3>

          <h3>
            Every tutorial on the channel starts the same way. Someone says "what if I tried this" and then three
            hours disappear. The result is usually a few hundred lines of code and a scroll effect that makes at least
            one person in the comments say "this is insane." I live for that comment.
          </h3>
        </div>
      </section>

      <section className="outro">
        <h1>Delivered</h1>
      </section>
    </div>
  );
}

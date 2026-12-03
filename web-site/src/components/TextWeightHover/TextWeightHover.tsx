/*
 * Text Weight Hover
 * İmlece yakın harflerin kalınlığı değişir: kalın harfler incelir, ince harfler kalınlaşır.
 * GSAP SplitText (harflere bölme) + gsap.ticker (yumuşak geçiş).
 * Font: Big Shoulders Display (değişken font, 100–900), public/fonts/.
 */
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { useEffect, useRef } from "react";
import "./TextWeightHover.css";

gsap.registerPlugin(SplitText);

const CONFIG = {
  proximityRadius: 300, // etki yarıçapı (px)
  smoothing: 0.1, // 0..1, kalınlığın hedefe yaklaşma hızı
  // Kalınlık bu adımlarla çizilir. Değişken fontta her yeni kalınlık değeri için
  // tarayıcı fontun yeni bir kopyasını kurar (çok yavaş); adımlar bunu az tutar.
  weightStep: 10,
};

type Character = {
  element: HTMLElement;
  baseWeight: number;
  hoverWeight: number;
  currentWeight: number;
  targetWeight: number;
  renderedWeight: number;
  centerX: number;
  centerY: number;
};

// Başlığı her kalınlık adımında bir kez, gizli olarak çiz. Tarayıcı değişken
// fontun her kalınlığını ilk kullanımda kurar; bunu yüklemede yapmak (~100ms)
// ilk hover'daki takılmayı önler.
function prewarmFontWeights(title: HTMLElement, thin: number, black: number) {
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText =
    "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;";

  const styles = getComputedStyle(title);
  box.style.fontFamily = styles.fontFamily;
  box.style.fontSize = styles.fontSize;
  box.style.textTransform = styles.textTransform;

  const text = (title.textContent ?? "").replace(/\s+/g, " ").trim();
  for (let weight = thin; weight <= black; weight += CONFIG.weightStep) {
    const span = document.createElement("span");
    span.style.fontWeight = String(weight);
    span.textContent = text;
    box.appendChild(span);
  }

  document.body.appendChild(box);
  void box.offsetWidth; // layout'u zorla ki her kalınlık şimdi kurulsun
  box.remove();
}

export default function TextWeightHover() {
  const spotlightRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const spotlight = spotlightRef.current;
    const title = titleRef.current;
    if (!spotlight || !title) return;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    document.fonts.ready.then(() => {
      if (cancelled) return;

      const rootStyles = getComputedStyle(spotlight);
      const getFontWeight = (name: string) => parseFloat(rootStyles.getPropertyValue(`--font-weight-${name}`));

      const WEIGHT_THIN = getFontWeight("thin");
      const WEIGHT_BLACK = getFontWeight("black");
      const WEIGHT_MIDPOINT = (WEIGHT_THIN + WEIGHT_BLACK) / 2;

      prewarmFontWeights(title, WEIGHT_THIN, WEIGHT_BLACK);

      const splitTitle = SplitText.create(title, {
        type: "lines, words, chars",
        linesClass: "spotlight-line",
      });

      title.classList.add("is-split");

      const characters: Character[] = (splitTitle.chars as HTMLElement[]).map((element) => {
        const weightName = element.closest<HTMLElement>("[data-weight]")?.dataset.weight ?? "black";
        const baseWeight = getFontWeight(weightName);

        return {
          element,
          baseWeight,
          hoverWeight: baseWeight > WEIGHT_MIDPOINT ? WEIGHT_THIN : WEIGHT_BLACK,
          currentWeight: baseWeight,
          targetWeight: baseWeight,
          renderedWeight: baseWeight,
          centerX: 0,
          centerY: 0,
        };
      });

      const cacheCharacterCenters = () => {
        characters.forEach((character) => {
          const rect = character.element.getBoundingClientRect();
          character.centerX = rect.left + rect.width / 2 + window.scrollX;
          character.centerY = rect.top + rect.height / 2 + window.scrollY;
        });
      };

      const handleMouseMove = (event: MouseEvent) => {
        characters.forEach((character) => {
          const distance = Math.hypot(event.pageX - character.centerX, event.pageY - character.centerY);
          const proximity = gsap.utils.clamp(0, 1, 1 - distance / CONFIG.proximityRadius);

          character.targetWeight = Math.round(
            gsap.utils.interpolate(character.baseWeight, character.hoverWeight, proximity),
          );
        });
      };

      const resetFontWeights = () => {
        characters.forEach((character) => {
          character.targetWeight = character.baseWeight;
        });
      };

      const animateFontWeights = () => {
        const smoothingFactor = 1 - Math.pow(1 - CONFIG.smoothing, gsap.ticker.deltaRatio());

        characters.forEach((character) => {
          const weightDifference = character.targetWeight - character.currentWeight;
          if (weightDifference === 0) return;

          character.currentWeight =
            Math.abs(weightDifference) < 0.5
              ? character.targetWeight
              : character.currentWeight + weightDifference * smoothingFactor;

          const roundedWeight = Math.round(character.currentWeight / CONFIG.weightStep) * CONFIG.weightStep;
          if (roundedWeight === character.renderedWeight) return;

          character.renderedWeight = roundedWeight;
          character.element.style.fontWeight = String(roundedWeight);
        });
      };

      cacheCharacterCenters();

      gsap.ticker.add(animateFontWeights);
      spotlight.addEventListener("mousemove", handleMouseMove);
      spotlight.addEventListener("mouseleave", resetFontWeights);
      window.addEventListener("resize", cacheCharacterCenters);

      cleanup = () => {
        gsap.ticker.remove(animateFontWeights);
        spotlight.removeEventListener("mousemove", handleMouseMove);
        spotlight.removeEventListener("mouseleave", resetFontWeights);
        window.removeEventListener("resize", cacheCharacterCenters);
        splitTitle.revert();
        title.classList.remove("is-split");
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section className="weight-hover" ref={spotlightRef}>
      <h1 className="spotlight-title" ref={titleRef}>
        Make your type <span data-weight="medium">do</span> <span data-weight="thin">somersaults</span>
      </h1>
    </section>
  );
}

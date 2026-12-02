import { useEffect, useRef } from "react";
import "./DepthSlider.css";

const slidesData = [
  { title: "Contour Study", image: "/photos/photo1.jpg" },
  { title: "Velum Drift", image: "/photos/photo2.jpg" },
  { title: "Quiet Exchange", image: "/photos/photo3.jpg" },
  { title: "Earth Routine", image: "/photos/photo4.jpg" },
  { title: "Metal Echo", image: "/photos/photo5.jpg" },
  { title: "Still Form", image: "/photos/photo6.jpg" },
];

// Tekerlek hassasiyeti ve yumuşatma (lerp) katsayısı
const WHEEL = 0.0015;
const TOUCH = 0.005;
const EASE = 0.05;

const lerp = (start: number, end: number, amount: number) => start + (end - start) * amount;

export default function DepthSlider() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const titleEl = titleRef.current;
    if (!section || !stage || !titleEl) return;

    const slideCount = slidesData.length;
    let scroll = 0;
    let scrollTarget = 0;
    let activeSlide = -1;
    let frame = 0;

    const slides = slidesData.map((data) => {
      const slide = document.createElement("div");
      slide.className = "slide";

      const image = document.createElement("div");
      image.className = "slide-media";
      image.style.backgroundImage = `url(${data.image})`;

      slide.appendChild(image);
      stage.appendChild(slide);

      return { slide, image, imageScale: 1.25 };
    });

    function updateSlider() {
      // Sidebar yüzünden pencere değil sahnenin genişliği kullanılır
      const vw = section!.clientWidth;
      const vh = section!.clientHeight;

      slides.forEach((item, slideIndex) => {
        const { slide, image } = item;

        // Sonsuz döngü: offset her zaman [-1, slideCount - 1) aralığına sarılır
        let slideOffset = scroll - slideIndex;
        slideOffset -= slideCount * Math.floor(slideOffset / slideCount);
        if (slideOffset >= slideCount - 1) slideOffset -= slideCount;

        // Gelen slide'ın fotoğrafı içeride hafif büyük başlar, ortaya gelince 1'e iner
        let imageTarget = 1.25;
        if (slideOffset > -1 && slideOffset < 0) imageTarget = lerp(1.25, 1, slideOffset + 1);
        if (slideOffset >= 0 && slideOffset < 1) imageTarget = 1;

        item.imageScale = lerp(item.imageScale, imageTarget, EASE);
        image.style.transform = `scale(${item.imageScale})`;

        // Görünmeyen slide'lar arkaya gizlenir
        if (slideOffset <= -1 || slideOffset >= 1) {
          slide.style.zIndex = "0";
          slide.style.transform = "translate3d(0, 0, -2000px) scale(0.01)";
          return;
        }

        slide.style.zIndex = String(
          Math.round((1 - Math.abs(slideOffset)) * 20) + (slideOffset > 0 ? 10 : 0),
        );

        // Sıradaki slide derinlikten öne doğru gelir
        if (slideOffset <= 0) {
          const enterProgress = slideOffset + 1;
          slide.style.transformOrigin = "center";
          slide.style.transform = `translate3d(0, 0, ${lerp(-700, 0, enterProgress)}px) scale(${lerp(0.4, 1, enterProgress)})`;
          return;
        }

        // Giden slide sırayla sola/sağa yukarı doğru dönerek uçar
        const dir = slideIndex % 2 === 0 ? -1 : 1;
        slide.style.transformOrigin = dir < 0 ? "top left" : "top right";
        slide.style.transform = `
          translate3d(${dir * vw * 0.3 * slideOffset}px, ${-vh * 0.75 * slideOffset}px, ${300 * slideOffset}px)
          rotateX(${40 * slideOffset}deg)
          rotateY(${dir * 50 * slideOffset}deg)
          rotateZ(${-dir * 20 * slideOffset}deg)
          scale(${1 + 0.5 * slideOffset})
        `;
      });

      const currentIndex = ((Math.round(scroll) % slideCount) + slideCount) % slideCount;
      if (currentIndex !== activeSlide) {
        activeSlide = currentIndex;
        titleEl!.textContent = slidesData[activeSlide].title;
      }
    }

    // Tekerlek sadece slider üzerinde yakalanır; sidebar normal kaymaya devam eder
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      scrollTarget += delta * WHEEL;
    };

    // Mobil: parmakla yukarı/aşağı sürükleme
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const y = e.touches[0].clientY;
      scrollTarget += (touchY - y) * TOUCH;
      touchY = y;
    };

    function animate() {
      scroll = lerp(scroll, scrollTarget, EASE);
      updateSlider();
      frame = requestAnimationFrame(animate);
    }

    section.addEventListener("wheel", onWheel, { passive: false });
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchmove", onTouchMove, { passive: false });
    animate();

    return () => {
      cancelAnimationFrame(frame);
      section.removeEventListener("wheel", onWheel);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchmove", onTouchMove);
      slides.forEach(({ slide }) => slide.remove());
    };
  }, []);

  return (
    <section ref={sectionRef} className="depth-slider">
      <div ref={stageRef} className="stage" />
      <div className="slider-bar">
        <p className="slider-label">Selected Work</p>
        <p ref={titleRef} className="slider-title" />
      </div>
    </section>
  );
}

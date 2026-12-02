import { useEffect, useRef } from "react";
import gsap from "gsap";
import { lenis } from "../../lenis";
import "./PhotoSlider.css";

const config = {
  slideCount: 8,
  slideMoveDistance: 1,
  slideHoldDistance: 0.25,
  slideEase: "power2.inOut",
  imageAspectRatio: 0.75,
  thumbnailScale: 0.35,
  thumbnailGap: 12,
  frameGutter: 15,
  entryScale: 0.25,
  entryRotation: 5,
  // Video slide'lar (indeks 0'dan başlar): 2 ve 5. Aralarında iki fotoğraf (3, 4) var.
  // Diğer slide'lar ortak /photos klasöründeki fotoğrafları gösterir (DepthSlider da aynılarını kullanır).
  photos: {
    0: "/photos/photo1.jpg",
    1: "/photos/photo2.jpg",
    3: "/photos/photo3.jpg",
    4: "/photos/photo4.jpg",
    6: "/photos/photo5.jpg",
    7: "/photos/photo6.jpg",
  } as Record<number, string>,
  videos: {
    2: { src: "/slider/video0.mp4", poster: "/slider/poster0.jpg" },
    5: { src: "/slider/video1.mp4", poster: "/slider/poster1.jpg" },
  } as Record<number, { src: string; poster: string }>,
  // Küçük resimde başka fotoğraf görünür; slide çerçeveye girince asıl fotoğraf gelir.
  // Slide 3: küçük resimde tek ayı, çerçeveye girince anne ayı ve yavruları.
  thumbnails: {
    3: "/slider/thumb3.jpg",
  } as Record<number, string>,
};

type MediaOptions = { poster: string; playable?: boolean };

// Video slide'larda videonun ilk karesi yerine kapak fotoğrafı görünür.
function createMediaElement(className: string, src: string, { poster, playable = false }: MediaOptions) {
  const element = document.createElement("div");
  element.className = className;

  const media = document.createElement("div");
  media.className = "media";

  const createImage = (url: string) => {
    const image = document.createElement("img");
    image.src = url;
    image.alt = "Slide Image";
    return image;
  };

  if (src.endsWith(".mp4") && playable) {
    const video = document.createElement("video");
    video.src = src;
    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.preload = "auto";
    media.appendChild(video);

    // Kapak, video oynamaya başlayana kadar (ve slide'dan çıkınca) videonun üstünde durur.
    const cover = createImage(poster);
    cover.className = "poster";
    media.appendChild(cover);
    video.addEventListener("playing", () => {
      cover.style.opacity = "0";
    });
  } else {
    // Küçük resimlerde video yok, sadece fotoğraf.
    media.appendChild(createImage(src.endsWith(".mp4") ? poster : src));
  }

  element.appendChild(media);
  return element;
}

// Scroll ile yatay kayan fotoğraf/video slider'ı (sabit sahne + scroll alanı).
export default function PhotoSlider() {
  const stage = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = stage.current!;
    const scrollSpacer = spacer.current!;
    const slideFrame = root.querySelector<HTMLElement>(".slide-frame")!;
    const slideWindow = root.querySelector<HTMLElement>(".slide-window")!;
    const pastContainer = root.querySelector<HTMLElement>(".past-thumbnails")!;
    const upcomingContainer = root.querySelector<HTMLElement>(".upcoming-thumbnails")!;

    const slideEase = gsap.parseEase(config.slideEase);
    const pastThumbnails: HTMLElement[] = [];
    const upcomingThumbnails: HTMLElement[] = [];
    const slides: HTMLElement[] = [];
    const slideMedia: HTMLElement[] = [];
    const slideVideos: (HTMLVideoElement | null)[] = [];

    for (let i = 0; i < config.slideCount; i++) {
      const video = config.videos[i];
      const poster = video?.poster ?? config.photos[i];
      const src = video?.src ?? poster;
      const options = { poster };

      const thumbSrc = config.thumbnails[i] ?? src;
      const past = createMediaElement("thumbnail", thumbSrc, options);
      const upcoming = createMediaElement("thumbnail", thumbSrc, options);
      const slide = createMediaElement("slide", src, { ...options, playable: true });

      pastContainer.appendChild(past);
      upcomingContainer.appendChild(upcoming);
      slideWindow.appendChild(slide);

      pastThumbnails.push(past);
      upcomingThumbnails.push(upcoming);
      slides.push(slide);
      slideMedia.push(slide.querySelector<HTMLElement>(".media")!);
      slideVideos.push(slide.querySelector("video"));
    }

    let layout = {
      moveDistance: 0,
      stepDistance: 0,
      thumbnailAreaWidth: 0,
      thumbnailWidth: 0,
      thumbnailSpacing: 0,
      slideWidth: 0,
    };

    function updateLayout() {
      // Sahne sidebar'ın yanında kalan alanı kaplar, o yüzden pencere değil sahne ölçülür.
      const stageWidth = root.clientWidth;
      const stageHeight = root.clientHeight;
      const viewportHeight = window.innerHeight;

      const frameHeight = Math.round(Math.min(stageHeight * 0.87, (stageWidth * 0.8) / config.imageAspectRatio));
      const frameWidth = Math.round(frameHeight * config.imageAspectRatio);

      const thumbnailHeight = frameHeight * config.thumbnailScale;
      const thumbnailWidth = thumbnailHeight * config.imageAspectRatio;
      const thumbnailAreaWidth = (stageWidth - frameWidth) / 2 - config.frameGutter + config.thumbnailGap;

      slideFrame.style.width = `${frameWidth}px`;
      slideFrame.style.height = `${frameHeight}px`;
      slideFrame.style.left = `${Math.round(stageWidth - frameWidth) / 2}px`;
      slideFrame.style.top = `${Math.round(stageHeight - frameHeight) / 2}px`;

      pastContainer.style.width = `${thumbnailAreaWidth}px`;
      upcomingContainer.style.width = `${thumbnailAreaWidth}px`;

      [...pastThumbnails, ...upcomingThumbnails].forEach((thumbnail) => {
        thumbnail.style.width = `${thumbnailWidth}px`;
        thumbnail.style.height = `${thumbnailHeight}px`;
      });

      const moveDistance = viewportHeight * config.slideMoveDistance;
      const holdDistance = viewportHeight * config.slideHoldDistance;
      const totalScrollDistance = (config.slideCount - 1) * moveDistance + (config.slideCount - 2) * holdDistance;

      scrollSpacer.style.height = `${totalScrollDistance + viewportHeight}px`;

      layout = {
        moveDistance,
        stepDistance: moveDistance + holdDistance,
        thumbnailAreaWidth,
        thumbnailWidth,
        thumbnailSpacing: thumbnailWidth + config.thumbnailGap,
        slideWidth: slideWindow.clientWidth,
      };
    }

    function getSlideProgress(scrollPosition: number) {
      const slideIndex = Math.floor(scrollPosition / layout.stepDistance);
      const scrollInsideStep = scrollPosition - slideIndex * layout.stepDistance;
      const moveProgress = gsap.utils.clamp(0, 1, scrollInsideStep / layout.moveDistance);
      return Math.min(slideIndex + slideEase(moveProgress), config.slideCount - 1);
    }

    function updateSlider(scrollPosition: number) {
      const slideProgress = getSlideProgress(scrollPosition);

      slides.forEach((slide, index) => {
        // Sıfıra çok yakın değerleri sıfırla: titreme ve yarım piksel kaymayı önler.
        let offset = index - slideProgress;
        if (Math.abs(offset) < 0.001) offset = 0;
        const video = slideVideos[index];
        const entryProgress = gsap.utils.clamp(0, 1, offset);

        const pastX = layout.thumbnailAreaWidth + offset * layout.thumbnailSpacing;
        const upcomingX = offset * layout.thumbnailSpacing - layout.thumbnailWidth;
        pastThumbnails[index].style.transform = `translate3d(${pastX}px, -50%, 0)`;
        upcomingThumbnails[index].style.transform = `translate3d(${upcomingX}px, -50%, 0)`;

        // Video slide'lar tam piksele oturur, yoksa oynarken kenarlar titrer.
        const slideX = offset * layout.slideWidth;
        slide.style.transform = `translate3d(${video ? Math.round(slideX) : slideX}px, 0, 0)`;
        slide.style.opacity = Math.abs(offset) < 1 ? "1" : "0";

        const imageScale = 1 + config.entryScale * entryProgress;
        const imageRotation = config.entryRotation * entryProgress;
        slideMedia[index].style.transform =
          entryProgress === 0 ? "none" : `scale(${imageScale}) rotate(${imageRotation}deg)`;

        if (video) {
          // Slide çerçeveye girer girmez (offset < 1) oynar, tamamen çıkınca durur.
          const isActive = Math.abs(offset) < 1;
          if (isActive && !video.dataset.played) {
            video.dataset.played = "1";
            video.currentTime = 0;
            video.play().catch(() => {});
          } else if (!isActive && video.dataset.played) {
            delete video.dataset.played;
            video.pause();
            slide.querySelector<HTMLElement>(".poster")!.style.opacity = "1";
          }
        }
      });
    }

    // Scroll değerini uygulamanın ortak Lenis'inden alırız (src/lenis.ts)
    const onScroll = ({ scroll }: { scroll: number }) => updateSlider(scroll);
    lenis.on("scroll", onScroll);

    const onResize = () => {
      updateLayout();
      updateSlider(lenis.scroll);
    };
    window.addEventListener("resize", onResize);

    updateLayout();
    updateSlider(lenis.scroll);

    return () => {
      window.removeEventListener("resize", onResize);
      lenis.off("scroll", onScroll);
      slideVideos.forEach((v) => v?.pause());
      // Sonraki açılışta eski elemanlar kalmasın
      [pastContainer, upcomingContainer, slideWindow].forEach((el) => el.replaceChildren());
    };
  }, []);

  return (
    <>
      <div ref={stage} className="photo-slider-stage">
        <div className="thumbnails past-thumbnails" />
        <div className="thumbnails upcoming-thumbnails" />
        <div className="slide-frame">
          <div className="slide-window" />
        </div>
      </div>
      <div ref={spacer} />
    </>
  );
}

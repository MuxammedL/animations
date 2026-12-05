export type Tutorial = {
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string;
  isNew?: boolean;
  hue: number; // thumbnail gradient rengi
};

export const tutorials: Tutorial[] = [
  { slug: "hand-sign", title: "Hand Sign", description: "A script signature writes itself stroke by stroke, with a pen mask running along each letter outline.", category: "Misc", date: "Dec 05, 2026", isNew: true, hue: 15 },
  { slug: "scroll-steps", title: "Scroll Steps", description: "A sticky image switches at each scroll step with a shape train, and the caption decodes.", category: "Scroll", date: "Dec 05, 2026", isNew: true, hue: 140 },
  { slug: "shape-reveal", title: "Shape Reveal", description: "A train of dithered color blocks flies across the card and the next image arrives as the last car.", category: "Misc", date: "Dec 05, 2026", isNew: true, hue: 85 },
  { slug: "image-parallax", title: "Image Parallax", description: "Images drift inside fixed frames as you scroll, or move as a whole, each with its own speed.", category: "Scroll", date: "Dec 05, 2026", isNew: true, hue: 55 },
  { slug: "title-fill", title: "Title Fill", description: "A big paragraph fills in line by line as you scroll, with a green dithered edge.", category: "Scroll", date: "Dec 05, 2026", isNew: true, hue: 95 },
  { slug: "scroll-tilt", title: "Scroll Tilt", description: "Big headings tilt with scroll speed and spring back, with six spring presets.", category: "Scroll", date: "Dec 05, 2026", isNew: true, hue: 160 },
  { slug: "scramble-text", title: "Scramble Text", description: "Letters turn into code symbols and decode left to right on hover, with a sliding underline.", category: "Mouse", date: "Dec 05, 2026", isNew: true, hue: 120 },
  { slug: "arc-cards", title: "Arc Cards", description: "Image cards roll along a big arc as you scroll, and the first one grows to fill the screen.", category: "Scroll", date: "Dec 04, 2026", isNew: true, hue: 200 },
  { slug: "paper-reveal", title: "Paper Reveal", description: "A folded letter in three.js that opens toward you in two steps as you scroll, with GLSL creases and grain.", category: "3D", date: "Dec 04, 2026", isNew: true, hue: 35 },
  { slug: "sticky-cards", title: "Sticky Cards", description: "A pinned section where cards swing in from the sides and stack into a deck as you scroll.", category: "Scroll", date: "Dec 04, 2026", isNew: true, hue: 75 },
  { slug: "text-weight-hover", title: "Text Weight Hover", description: "Letters near the cursor swap weight: bold ones go thin, thin ones go bold.", category: "Mouse", date: "Dec 03, 2026", isNew: true, hue: 0 },
  { slug: "page-transition", title: "Page Transition", description: "The old page shrinks away while the new one slides up over it, with the View Transitions API.", category: "Misc", date: "Dec 03, 2026", isNew: true, hue: 40 },
  { slug: "sparkle-hover", title: "Sparkle Hover", description: "The image breaks into tiles under the cursor and a 4-point star opens between them.", category: "Mouse", date: "Dec 03, 2026", isNew: true, hue: 100 },
  { slug: "depth-slider", title: "Depth Slider", description: "An endless 3D slider where cards fly up and away as you scroll.", category: "3D", date: "Dec 02, 2026", isNew: true, hue: 130 },
  { slug: "image-trail", title: "Image Trail", description: "Stickers pop out and fly along the cursor path.", category: "Mouse", date: "Dec 02, 2026", isNew: true, hue: 45 },
  { slug: "landing-reveal", title: "Landing Reveal", description: "WebGL logo reveal on the landing hero.", category: "Landing Page", date: "Nov 20, 2026", isNew: true, hue: 280 },
  { slug: "particle-logo", title: "Particle Logo", description: "A WebGL particle logo that scatters away from the cursor.", category: "Mouse", date: "Dec 01, 2026", isNew: true, hue: 20 },
  { slug: "text-line-reveal", title: "Text Line Reveal", description: "Lines of text slide up from a mask with GSAP SplitText.", category: "Scroll", date: "Dec 01, 2026", isNew: true, hue: 240 },
  { slug: "elastic-line", title: "Elastic Line", description: "An SVG line that bends under the cursor and springs back.", category: "Mouse", date: "Dec 01, 2026", isNew: true, hue: 160 },
  { slug: "fill-button", title: "Fill Button", description: "A button filled by animated circles on hover.", category: "Mouse", date: "Dec 01, 2026", isNew: true, hue: 310 },
  { slug: "follower-cursor", title: "Follower Cursor", description: "A smooth custom cursor with hover states and text.", category: "Mouse", date: "Dec 01, 2026", isNew: true, hue: 90 },
  { slug: "scroll-letters", title: "Scroll Letters", description: "A pinned section where letters fill in step by step while the text changes.", category: "Scroll", date: "Dec 01, 2026", isNew: true, hue: 50 },
  { slug: "scroll-shapes", title: "Scroll Drift", description: "Rows of shapes slide sideways as you scroll, in opposite directions.", category: "Scroll", date: "Dec 01, 2026", isNew: true, hue: 330 },
  { slug: "photo-slider", title: "Photo Slider", description: "A scroll-driven photo and video slider with thumbnails that swap to the real image.", category: "Scroll", date: "Dec 01, 2026", isNew: true, hue: 25 },
  { slug: "lens-slider", title: "Lens Slider", description: "A WebGL lens-distortion image slider.", category: "3D", date: "Nov 18, 2026", isNew: true, hue: 190 },
  { slug: "mask-section-transition", title: "Mask Section Transition", description: "Sections reveal each other through a scroll-driven mask.", category: "Scroll", date: "Nov 12, 2026", isNew: true, hue: 260 },
  { slug: "background-image-parallax", title: "Background Image Parallax", description: "A smooth parallax background built with GSAP ScrollTrigger.", category: "Scroll", date: "Nov 02, 2026", isNew: true, hue: 200 },
  { slug: "mouse-image-distortion", title: "Mouse Image Distortion", description: "Distort an image with the cursor using Three.js shaders.", category: "Mouse", date: "Oct 21, 2026", isNew: true, hue: 330 },
  { slug: "horizontal-scroll", title: "Horizontal Scroll", description: "Turn vertical scrolling into a horizontal gallery.", category: "Scroll", date: "Sep 30, 2026", hue: 30 },
  { slug: "zoom-parallax", title: "Zoom Parallax", description: "Images scale at different speeds while you scroll.", category: "Scroll", date: "Sep 14, 2026", hue: 150 },
  { slug: "magnetic-button", title: "Magnetic Button", description: "Buttons that stick to the cursor with elastic easing.", category: "Mouse", date: "Aug 28, 2026", hue: 290 },
  { slug: "blend-mode-cursor", title: "Blend Mode Cursor", description: "A custom cursor using mix-blend-mode.", category: "Mouse", date: "Aug 10, 2026", hue: 60 },
  { slug: "ripple-shader", title: "Ripple Shader", description: "Water ripples on an image with a fragment shader.", category: "3D", date: "Jul 22, 2026", hue: 180 },
  { slug: "3d-glass-effect", title: "3D Glass Effect", description: "Refractive glass material with React Three Fiber.", category: "3D", date: "Jul 03, 2026", hue: 220 },
  { slug: "curved-menu", title: "Curved Menu", description: "A full-screen menu with an SVG curved edge.", category: "Menu", date: "Jun 18, 2026", hue: 10 },
  { slug: "awwwards-landing-page", title: "Awwwards Landing Page", description: "A landing page with layered scroll animations.", category: "Landing Page", date: "Jun 01, 2026", hue: 100 },
  { slug: "image-pixel-loading", title: "Image Pixel Loading", description: "Images resolve from big pixels to sharp.", category: "Misc", date: "May 15, 2026", hue: 340 },
];

export const categories = ["All", "Scroll", "Mouse", "3D", "Menu", "Landing Page", "Misc"];

export const groups = categories
  .filter((c) => c !== "All")
  .map((c) => ({ name: c, items: tutorials.filter((t) => t.category === c) }))
  .filter((g) => g.items.length);

// En son eklenen grup (en yeni tarih): sidebar'da "New" rozeti alır.
// Yeni animasyonlar daha yeni bir tarihle eklenince rozet kendiliğinden onlara geçer.
const latestTime = Math.max(...tutorials.map((t) => Date.parse(t.date)));
export const isLatest = (t: Tutorial) => Date.parse(t.date) === latestTime;

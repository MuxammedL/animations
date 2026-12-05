export type Tutorial = {
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string;
  isNew?: boolean;
  badge?: boolean;
  source?: Source; // referans alınan site // sidebar'da mavi "New" rozeti
  hue: number; // thumbnail gradient rengi
};

export type Source = { name: string; url?: string };

// Animasyonların referans alındığı yerler
const SOURCES = {
  chande: { name: "chandebootcamp.com", url: "https://www.chandebootcamp.com/" },
  giats: { name: "giats.me", url: "https://giats.me/" },
  shi: { name: "shi-studio" },
} satisfies Record<string, Source>;

const FROM: Record<string, Source> = {
  "sparkle-hover": SOURCES.chande,
  "scramble-text": SOURCES.chande,
  "scroll-tilt": SOURCES.chande,
  "title-fill": SOURCES.chande,
  "image-parallax": SOURCES.chande,
  "shape-reveal": SOURCES.chande,
  "scroll-steps": SOURCES.chande,
  "hand-sign": SOURCES.chande,
  "stamp-space": SOURCES.chande,
  "poster-stack": SOURCES.chande,
  "circle-pets": SOURCES.chande,
  "peek-circles": SOURCES.chande,
  "dock-loader": SOURCES.chande,
  "column-curtain": SOURCES.chande,
  "mosaic-field": SOURCES.chande,
  "grid-menu": SOURCES.chande,
  "story-zoom": SOURCES.chande,
  "signal-chips": SOURCES.chande,
  "mascot-cursor": SOURCES.chande,
  "watching-eye": SOURCES.chande,
  "drag-wall": SOURCES.chande,
  "member-ring": SOURCES.chande,
  "silk-lines": SOURCES.giats,
  "glass-bubbles": SOURCES.giats,
  "sliding-tiles": SOURCES.giats,
  "scatter-words": SOURCES.giats,
  "fluid-cursor": SOURCES.giats,
  "slide-menu": SOURCES.giats,
  "card-loader": SOURCES.giats,
  "card-transition": SOURCES.giats,
  "footer-reveal": SOURCES.giats,
  "pinned-projects": SOURCES.giats,
  "page-transition": SOURCES.shi,
};

const list: Tutorial[] = [
  { slug: "glass-bubbles", title: "Glass Bubbles", description: "Weightless glass, ink and color-shifting spheres drift over dark silk, refracting it and lit by a studio HDR; the cursor pushes through them.", category: "3D", date: "Dec 06, 2026", isNew: true, badge: true, hue: 285 },
  { slug: "stamp-space", title: "Stamp Space", description: "An endless 3D field of perforated photo stamps: drag, scroll or fly with WASD through fog, click a stamp to pull it into a lightbox.", category: "3D", date: "Dec 05, 2026", isNew: true, badge: true, hue: 28 },
  { slug: "poster-stack", title: "Poster Stack", description: "Scroll-driven paper physics: posters fly in, curl and land on a pile that flaps and slides, then rings of color wash over the screen.", category: "3D", date: "Dec 05, 2026", isNew: true, badge: true, hue: 45 },
  { slug: "circle-pets", title: "Circle Pets", description: "Hidden 3D creatures in three circles: hover a center to reveal a fluttering butterfly, a swimming koi or a hopping frog with soft shadows.", category: "3D", date: "Dec 05, 2026", isNew: true, badge: true, hue: 30 },
  { slug: "peek-circles", title: "Peek Circles", description: "A glass drop follows the cursor; over each circle it swells and reveals a hidden picture whose edge breaks into shrinking mosaic tiles.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 160 },
  { slug: "dock-loader", title: "Dock Loader", description: "A loading bar with block-revealed words and a stuttering percentage that slides to the top and turns into the site header. Scrub the timeline.", category: "Misc", date: "Dec 05, 2026", isNew: true, badge: true, hue: 95 },
  { slug: "column-curtain", title: "Column Curtain", description: "Page transitions with dithered color columns: a sweeping curtain, a split curtain meeting mid-screen, or a stacked card slide.", category: "Misc", date: "Dec 05, 2026", isNew: true, badge: true, hue: 30 },
  { slug: "mosaic-field", title: "Mosaic Field", description: "A WebGL field of green columns flowing upward, broken into embossed mosaic tiles that shrink, scatter or ripple around the cursor.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 120 },
  { slug: "grid-menu", title: "Grid Menu", description: "A fullscreen 12×6 grid menu: cells draw in diagonally, the cursor leaves a glowing pixel trail and member cells reveal portraits behind a color train.", category: "Menu", date: "Dec 05, 2026", isNew: true, badge: true, hue: 140 },
  { slug: "story-zoom", title: "Story Zoom", description: "A pinned frame where each next picture grows out of the bottom-left corner behind a train of color blocks as you scroll.", category: "Scroll", date: "Dec 05, 2026", isNew: true, badge: true, hue: 70 },
  { slug: "signal-chips", title: "Signal Chips", description: "Two live icons: a signal line you can pluck like a rubber band, and a mouth that smiles with scroll and bites the cursor.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 50 },
  { slug: "mascot-cursor", title: "Mascot Cursor", description: "A character chases the cursor with a lag and tilts with speed, while the cursor turns into a rounded Figma-style arrow.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 95 },
  { slug: "watching-eye", title: "Watching Eye", description: "An SVG eye opens when it scrolls into view, looks around, then follows the cursor and blinks at random.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 35 },
  { slug: "drag-wall", title: "Drag Wall", description: "A collage board of photos and stickers you can pick up and drag anywhere.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 150 },
  { slug: "member-ring", title: "Member Ring", description: "A progress ring around a photo fills up, then color rings spread from the center to swap to the next member.", category: "Misc", date: "Dec 05, 2026", isNew: true, badge: true, hue: 110 },
  { slug: "slide-menu", title: "Slide Menu", description: "Opening the menu shrinks the page into a card that slides away, while the links fly in one by one.", category: "Menu", date: "Dec 05, 2026", isNew: true, badge: true, hue: 250 },
  { slug: "card-transition", title: "Card Transition", description: "Switching pages folds the page into a card that slides out, a loading card passes through, and the next page slides in.", category: "Misc", date: "Dec 05, 2026", isNew: true, badge: true, hue: 290 },
  { slug: "card-loader", title: "Card Loader", description: "A percent counter and a name swap, then the loader turns into a card and slides out as the page slides in.", category: "Landing Page", date: "Dec 05, 2026", isNew: true, badge: true, hue: 30 },
  { slug: "footer-reveal", title: "Footer Reveal", description: "The footer slides out from under the last section, with arrow links, a wavy email underline and a fading scrollbar.", category: "Scroll", date: "Dec 05, 2026", isNew: true, badge: true, hue: 340 },
  { slug: "pinned-projects", title: "Pinned Projects", description: "Project cards stack as you scroll: background images hold still, names stay pinned, the title appears letter by letter.", category: "Scroll", date: "Dec 05, 2026", isNew: true, badge: true, hue: 60 },
  { slug: "fluid-cursor", title: "Fluid Cursor", description: "The cursor leaves an ink trail from a small fluid simulation that swirls, fades and flips the colors under it.", category: "Mouse", date: "Dec 05, 2026", isNew: true, badge: true, hue: 210 },
  { slug: "silk-lines", title: "Silk Lines", description: "Dark silk waves in a GLSL shader: noise-bent sine lines that drift slowly and bend toward the cursor.", category: "3D", date: "Dec 05, 2026", isNew: true, badge: true, hue: 270 },
  { slug: "sliding-tiles", title: "Sliding Tiles", description: "Holes in a cover over the image slide around like a sliding puzzle, with an endless text strip below.", category: "Misc", date: "Dec 05, 2026", isNew: true, badge: true, hue: 180 },
  { slug: "scatter-words", title: "Scatter Words", description: "Words fly in from random 3D positions and land in place as you scroll, building the sentence.", category: "Scroll", date: "Dec 05, 2026", isNew: true, badge: true, hue: 300 },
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

export const tutorials: Tutorial[] = list.map((t) => ({ ...t, source: FROM[t.slug] }));

export const categories = ["All", "Scroll", "Mouse", "3D", "Menu", "Landing Page", "Misc"];

export const groups = categories
  .filter((c) => c !== "All")
  .map((c) => ({ name: c, items: tutorials.filter((t) => t.category === c) }))
  .filter((g) => g.items.length);

// Sidebar'da "New" rozeti: sadece badge: true olanlar.
export const isLatest = (t: Tutorial) => !!t.badge;

import type { ComponentType } from "react";
import LandingReveal from "./components/LandingReveal/LandingReveal";
import LensSlider from "./components/LensSlider/LensSlider";
import ParticleLogo from "./components/ParticleLogo/ParticleLogo";
import TextReveal from "./components/TextReveal/TextReveal";
import ElasticLine from "./components/ElasticLine/ElasticLine";
import FillButton from "./components/FillButton/FillButton";
import ScrollLetters from "./components/ScrollLetters/ScrollLetters";
import ScrollShapes from "./components/ScrollShapes/ScrollShapes";
import PhotoSlider from "./components/PhotoSlider/PhotoSlider";
import FollowerCursor from "./components/FollowerCursor/FollowerCursor";
import ImageTrail from "./components/ImageTrail/ImageTrail";
import DepthSlider from "./components/DepthSlider/DepthSlider";
import SparkleHover from "./components/SparkleHover/SparkleHover";
import PageTransition from "./components/PageTransition/PageTransition";
import TextWeightHover from "./components/TextWeightHover/TextWeightHover";
import StickyCards from "./components/StickyCards/StickyCards";
import PaperReveal from "./components/PaperReveal/PaperReveal";
import ArcCards from "./components/ArcCards/ArcCards";
import ScrambleText from "./components/ScrambleText/ScrambleText";
import ScrollTilt from "./components/ScrollTilt/ScrollTilt";
import TitleFill from "./components/TitleFill/TitleFill";
import ImageParallax from "./components/ImageParallax/ImageParallax";
import ShapeReveal from "./components/ShapeReveal/ShapeReveal";
import ScrollSteps from "./components/ScrollSteps/ScrollSteps";
import HandSign from "./components/HandSign/HandSign";

// Gerçekten yazılmış animasyonlar. Yenisini yazınca buraya slug ile ekle.
// Burada olmayan her animasyon sidebar ve blogda kilitli görünür.
export const implemented: Record<string, ComponentType> = {
  "landing-reveal": LandingReveal,
  "lens-slider": LensSlider,
  "particle-logo": ParticleLogo,
  "text-line-reveal": TextReveal,
  "elastic-line": ElasticLine,
  "fill-button": FillButton,
  "scroll-letters": ScrollLetters,
  "scroll-shapes": ScrollShapes,
  "photo-slider": PhotoSlider,
  "follower-cursor": FollowerCursor,
  "image-trail": ImageTrail,
  "depth-slider": DepthSlider,
  "sparkle-hover": SparkleHover,
  "page-transition": PageTransition,
  "text-weight-hover": TextWeightHover,
  "sticky-cards": StickyCards,
  "paper-reveal": PaperReveal,
  "arc-cards": ArcCards,
  "scramble-text": ScrambleText,
  "scroll-tilt": ScrollTilt,
  "title-fill": TitleFill,
  "image-parallax": ImageParallax,
  "shape-reveal": ShapeReveal,
  "scroll-steps": ScrollSteps,
  "hand-sign": HandSign,
};

export const isImplemented = (slug: string) => slug in implemented;

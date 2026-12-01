import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Tüm uygulama için tek Lenis: her sayfadaki scroll bununla yumuşatılır.
// Sayfalar kendi Lenis'ini oluşturmaz; scroll değerine `lenis.on("scroll", ...)` ile bağlanır.
//
// respectReducedMotion: false -> Lenis varsayılan olarak işletim sisteminin "hareketi azalt"
// ayarı açıksa yumuşatmayı kapatır. Bu proje bir animasyon vitrini olduğu için bilerek yok sayıyoruz.
// Gerçek bir sitede bunu açık bırakmak (varsayılan) erişilebilirlik için daha doğru olur.
export const lenis = new Lenis({ lerp: 0.08, respectReducedMotion: false });

// ScrollTrigger Lenis'in scroll değerini her karede bilsin
lenis.on("scroll", ScrollTrigger.update);

const tick = (time: number) => lenis.raf(time * 1000);
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);

// Vite sıcak yenilemede ikinci bir Lenis oluşmasın
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  });
}

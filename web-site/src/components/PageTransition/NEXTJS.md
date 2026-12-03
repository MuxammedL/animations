# Page Transition — Next.js (App Router) kurulumu

Bu klasördeki demo saf React + `document.startViewTransition` ile çalışır.
Aşağısı aynı geçişin **Next.js App Router** projesinde nasıl kurulduğu
(kaynak: `shi-studio` projesi, Next 14 + React 18). Yeni bir Next.js projesine
eklerken adımları sırayla uygula.

Efekt: eski sayfa yukarı kayar (-100px), %90'a küçülür ve opacity 0.5'e iner;
yeni sayfa alttan (`translateY(100%)`) kayarak gelir. 1000ms,
`cubic-bezier(0.76, 0, 0.24, 1)`.

## 1. Paket

```bash
npm install next-view-transitions
```

`next-view-transitions`, Next router'ın sayfa değişimini
`document.startViewTransition` içine sarar. Tarayıcı desteklemiyorsa normal
geçiş yapar.

## 2. `app/layout.tsx` — `<ViewTransitions>` ile sar

`<ViewTransitions>` en dışta, `<html>`'in hemen içinde olmalı.
`<BackForwardTransition />` (adım 6) onun **içinde** render edilmeli.

```tsx
import { ViewTransitions } from "next-view-transitions";
import BackForwardTransition from "@/components/layouts/BackForwardTransition";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <ViewTransitions>
        <BackForwardTransition />
        <body>{children}</body>
      </ViewTransitions>
    </html>
  );
}
```

shi-studio'da sıra: `NextIntlClientProvider > ViewTransitions > BackForwardTransition + ReactLenis(root) > body`.

## 3. `constants/const.ts` — animasyon fonksiyonu

Tüm sayfa geçtiği için pseudo-element `root`'tur.

```ts
export const pageAnimation = () => {
  document.documentElement.animate(
    [
      { opacity: 1, scale: 1, transform: "translateY(0)" },
      { opacity: 0.5, scale: 0.9, transform: "translateY(-100px)" },
    ],
    {
      duration: 1000,
      easing: "cubic-bezier(0.76, 0, 0.24, 1)",
      fill: "forwards",
      pseudoElement: "::view-transition-old(root)",
    }
  );

  document.documentElement.animate(
    [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
    {
      duration: 1000,
      easing: "cubic-bezier(0.76, 0, 0.24, 1)",
      fill: "forwards",
      pseudoElement: "::view-transition-new(root)",
    }
  );
};
```

## 4. `app/globals.css` — varsayılan crossfade'i kapat

Tarayıcının kendi fade animasyonu kapatılır, katman sırası ayarlanır
(yeni sayfa eskisinin üstünde).

```css
::view-transition-group(root) {
  z-index: auto !important;
}

::view-transition-image-pair(root) {
  isolation: isolate;
  will-change: transform, opacity, scale;
  z-index: 1;
}

::view-transition-new(root) {
  z-index: 2;
  animation: none !important;
}

::view-transition-old(root) {
  z-index: 1;
  animation: none !important;
}
```

Eski sayfa kararırken arkada `html`/`body` arka planı görünür; istenen renge ayarla.

## 5. Linkler — `useTransitionRouter` ile yönlendir

Düz `next/link` geçişi tetiklemez. Tıklamayı engelleyip
`router.push(path, { onTransitionReady: pageAnimation })` çağır.
shi-studio'daki ortak bileşen (`components/ui/Navigation.tsx`):

```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransitionRouter } from "next-view-transitions";
import { pageAnimation } from "@/constants/const";

type NavigationProps = { href: string; children: React.ReactNode; className?: string };

export default function Navigation({ href, children, className }: NavigationProps) {
  const pathname = usePathname();
  const router = useTransitionRouter();

  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        if (pathname === href) return; // aynı sayfaya geçiş yapma
        router.push(href, { onTransitionReady: pageAnimation });
      }}
    >
      {children}
    </Link>
  );
}
```

Notlar:
- shi-studio'da `Navigation` ve `AnimatedButton` push'tan önce **351ms**
  bekliyor (`setTimeout`), buton/hover animasyonu bitsin diye. Gerek yoksa kaldır.
- Navbar menüsü açıksa: önce menüyü GSAP ile kapat, `onComplete` içinde
  `flushSync(() => setMenuOpen(false))` ile kapalı hali DOM'a yaz, **sonra**
  `router.push`. Yoksa geçişin aldığı ekran görüntüsünde menü yarı açık kalır
  (`components/layouts/navbar/index.tsx` → `closeMenu(onClosed)`).

## 6. Geri / ileri tuşu — `BackForwardTransition`

`next-view-transitions` popstate'te de view transition başlatır ama
`pageAnimation`'ı çalıştırmaz; globals.css varsayılan animasyonu kapattığı için
geri/ileri sert bir kesme gibi görünür. Bu bileşen popstate'ten hemen sonra
başlayan geçişi yakalayıp aynı animasyonu oynatır.
`<ViewTransitions>` içinde render edilmeli ki listener kütüphanenin
listener'ından **önce** kaydolsun.

```tsx
"use client";
import { useEffect } from "react";
import { pageAnimation } from "@/constants/const";

const BackForwardTransition = () => {
  useEffect(() => {
    if (!("startViewTransition" in document)) return;

    type StartViewTransition = (cb: () => unknown) => { ready: Promise<void> };
    const doc = document as Document & { startViewTransition: StartViewTransition };
    const original = doc.startViewTransition.bind(doc);
    let fromPopState = false;

    doc.startViewTransition = (cb) => {
      const transition = original(cb);
      if (fromPopState) {
        fromPopState = false;
        transition.ready.then(pageAnimation).catch(() => {});
      }
      return transition;
    };

    const onPopState = () => {
      fromPopState = true;
      // kütüphane geçişi kendi listener'ında senkron başlatır; başlatmadıysa bayrağı düşür
      setTimeout(() => {
        fromPopState = false;
      }, 0);
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);
      doc.startViewTransition = original;
    };
  }, []);

  return null;
};

export default BackForwardTransition;
```

## 7. İsteğe bağlı — yeni sayfa açılışı

shi-studio her sayfayı `PageWrapper` ile sarar: mount'ta en üste scroll eder
ve içeriği framer-motion ile 0.75s gecikmeyle fade-in yapar
(`components/ui/PageWrapper.tsx`). Geçişin kendisi için şart değil.

## Bu demoyla farkı

| | Next.js (shi-studio) | Bu demo |
|---|---|---|
| Tetikleme | `useTransitionRouter().push` | `document.startViewTransition` + `flushSync` |
| Kapsam | tüm sayfa (`root`) | sadece demo alanı (`view-transition-name: page-transition`), sidebar sabit |
| Pseudo-element | `::view-transition-*(root)` | `::view-transition-*(page-transition)` |
| Geri/ileri | `BackForwardTransition` | yok (sayfa içi state) |

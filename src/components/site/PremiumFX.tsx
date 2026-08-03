import { useEffect, useRef, useState } from "react";

/**
 * PremiumFX — a full-viewport, GPU-cheap cinematic effects stack that sits
 * above the CosmicSky starfield and below all page content.
 *
 * Layers (back → front):
 *  1. Aurora ribbons  — slow drifting chromatic sheets (CSS-animated conic/radials)
 *  2. Light shafts    — volumetric god-rays anchored to the top of the viewport
 *  3. Cursor lens     — a soft specular light that tracks the pointer
 *  4. Scanline + grain— fine film grain and a whisper-thin scan sweep
 *  5. Edge vignette   — anamorphic corner falloff for depth
 *
 * Everything is pointer-events-none, so every button underneath stays clickable.
 */
export function PremiumFX() {
  const lensRef = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Pointer-tracked specular lens (rAF-throttled, transform-only).
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let x = window.innerWidth / 2;
    let y = window.innerHeight * 0.3;
    let tx = x;
    let ty = y;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
    };
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      const el = lensRef.current;
      if (el) el.style.transform = `translate3d(${x - 340}px, ${y - 340}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  // Scroll progress for the top beam.
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[2] overflow-hidden">
        {/* 1 · Aurora ribbons */}
        <div className="fx-aurora fx-aurora-a" />
        <div className="fx-aurora fx-aurora-b" />
        <div className="fx-aurora fx-aurora-c" />

        {/* 2 · Volumetric light shafts */}
        <div className="fx-shafts" />

        {/* 3 · Cursor specular lens */}
        <div ref={lensRef} className="fx-lens" />

        {/* 4 · Grain + scan sweep */}
        <div className="fx-grain" />
        <div className="fx-scan" />

        {/* 5 · Anamorphic vignette */}
        <div className="fx-vignette" />
      </div>

      {/* Scroll progress filament — reads as instrumentation, not chrome */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]">
        <div
          className="h-full origin-left transition-transform duration-150 ease-out"
          style={{
            transform: `scaleX(${progress})`,
            background:
              "linear-gradient(90deg, transparent, oklch(0.74 0.20 248 / 0.9) 20%, oklch(0.96 0.004 250) 55%, oklch(0.62 0.215 252 / 0.9) 85%, transparent)",
            boxShadow: "0 0 18px oklch(0.62 0.215 252 / 0.8)",
          }}
        />
      </div>
    </>
  );
}

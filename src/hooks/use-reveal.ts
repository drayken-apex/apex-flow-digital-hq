import { useEffect, useRef, useState } from "react";

/**
 * useReveal — IntersectionObserver-driven entrance state. Returns a ref to
 * attach and a boolean once the element has entered the viewport.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return { ref, shown };
}

/**
 * useTilt — pointer-reactive 3D tilt with specular highlight coordinates,
 * written straight to CSS custom properties so paint stays on the compositor.
 */
export function useTilt<T extends HTMLElement = HTMLDivElement>(strength = 8) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--tilt-x", `${(0.5 - py) * strength}deg`);
      el.style.setProperty("--tilt-y", `${(px - 0.5) * strength}deg`);
      el.style.setProperty("--spec-x", `${px * 100}%`);
      el.style.setProperty("--spec-y", `${py * 100}%`);
      el.style.setProperty("--spec-o", "1");
    };
    const onLeave = () => {
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
      el.style.setProperty("--spec-o", "0");
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [strength]);

  return ref;
}

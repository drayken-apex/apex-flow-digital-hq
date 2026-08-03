import { useEffect, useRef } from "react";
import { CLASS_RGB, type StarInfo } from "@/lib/star-atlas";

/**
 * StarPortrait — a procedurally rendered image of a specific star. Colour comes
 * from its spectral class, disc size from its radius, and the surface is built
 * from layered granulation, limb darkening, corona and diffraction spikes so
 * each star in the atlas gets its own picture without shipping bitmaps.
 */
export function StarPortrait({ star, size = 128 }: { star: StarInfo; size?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    cv.width = size * dpr;
    cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const [r, g, b] = CLASS_RGB[star.cls];
    const rgb = (a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;
    const cx = size / 2;
    const cy = size / 2;

    // Disc radius scales with the star's true size, compressed logarithmically
    // so a 764-solar-radius supergiant still fits beside a dwarf.
    const t = Math.min(1, Math.log10(Math.max(1, star.radius)) / 3);
    const R = size * (0.14 + t * 0.2);

    // Deterministic pseudo-random per star so the portrait never re-shuffles.
    let seed = 0;
    for (let i = 0; i < star.bayer.length; i++) seed = (seed * 31 + star.bayer.charCodeAt(i)) % 99991;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };

    // Outer corona
    const halo = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, size * 0.5);
    halo.addColorStop(0, rgb(0.4));
    halo.addColorStop(0.35, rgb(0.14));
    halo.addColorStop(1, rgb(0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    // Diffraction spikes — hotter stars get sharper, longer spikes
    const spike = star.cls === "O" || star.cls === "B" || star.cls === "A" ? 1 : 0.6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      const len = size * (0.34 + 0.16 * spike) * (i % 2 ? 0.7 : 1);
      const grd = ctx.createLinearGradient(-len, 0, len, 0);
      grd.addColorStop(0, rgb(0));
      grd.addColorStop(0.5, rgb(0.5 * spike));
      grd.addColorStop(1, rgb(0));
      ctx.fillStyle = grd;
      ctx.fillRect(-len, -0.7, len * 2, 1.4);
    }
    ctx.restore();

    // Photosphere with limb darkening
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    const disc = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.05, cx, cy, R);
    disc.addColorStop(0, "rgba(255,255,255,1)");
    disc.addColorStop(0.35, rgb(1));
    disc.addColorStop(0.82, `rgba(${r * 0.85}, ${g * 0.72}, ${b * 0.62}, 1)`);
    disc.addColorStop(1, `rgba(${r * 0.6}, ${g * 0.45}, ${b * 0.36}, 1)`);
    ctx.fillStyle = disc;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Convective granulation / starspots
    const cells = 90;
    for (let i = 0; i < cells; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * R;
      const gx = cx + Math.cos(a) * d;
      const gy = cy + Math.sin(a) * d;
      const gr = R * (0.06 + rnd() * 0.14);
      const dark = rnd() > 0.55;
      const cell = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      cell.addColorStop(0, dark ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.16)");
      cell.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cell;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cool stars get a few large spots; hot stars get bright plage
    const spots = star.cls === "M" || star.cls === "K" ? 4 : 2;
    for (let i = 0; i < spots; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * R * 0.8;
      const sx = cx + Math.cos(a) * d;
      const sy = cy + Math.sin(a) * d;
      const sr = R * (0.1 + rnd() * 0.16);
      const sp = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      const cool = star.cls === "M" || star.cls === "K";
      sp.addColorStop(0, cool ? "rgba(60,10,0,0.4)" : "rgba(255,255,255,0.35)");
      sp.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Chromospheric rim
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = rgb(0.75);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner bloom over the whole disc
    ctx.globalCompositeOperation = "lighter";
    const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
    bloom.addColorStop(0, rgb(0.28));
    bloom.addColorStop(1, rgb(0));
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, size, size);
  }, [star, size]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Rendered portrait of ${star.bayer}, a ${star.type.toLowerCase()}`}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-xl border border-white/10 bg-[oklch(0.08_0.01_252)]"
    />
  );
}

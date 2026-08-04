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

    // Deep-field backdrop: a handful of faint background stars behind the disc
    ctx.save();
    for (let i = 0; i < 60; i++) {
      const bx = rnd() * size;
      const by = rnd() * size;
      if (Math.hypot(bx - cx, by - cy) < R * 1.15) continue;
      ctx.fillStyle = `rgba(228, 236, 255, ${0.06 + rnd() * 0.3})`;
      ctx.beginPath();
      ctx.arc(bx, by, 0.3 + rnd() * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.globalCompositeOperation = "lighter";

    // Outer corona — three stacked falloffs for a volumetric atmosphere
    for (const [r0, r1, a] of [
      [R * 0.7, size * 0.52, 0.3],
      [R * 0.85, size * 0.34, 0.26],
      [R * 0.95, R * 1.35, 0.4],
    ] as const) {
      const halo = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
      halo.addColorStop(0, rgb(a));
      halo.addColorStop(0.4, rgb(a * 0.3));
      halo.addColorStop(1, rgb(0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);
    }

    // Coronal rays — fine radial streamers, denser on hot stars
    const hot = star.cls === "O" || star.cls === "B" || star.cls === "A";
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < (hot ? 46 : 30); i++) {
      const a = rnd() * Math.PI * 2;
      const len = R * (1.15 + rnd() * (hot ? 1.5 : 0.9));
      const gr = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      gr.addColorStop(0, rgb(0.16 + rnd() * 0.16));
      gr.addColorStop(1, rgb(0));
      ctx.strokeStyle = gr;
      ctx.lineWidth = 0.5 + rnd() * 1.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();

    // Diffraction spikes — hotter stars get sharper, longer spikes
    const spike = hot ? 1 : 0.6;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      const len = size * (0.4 + 0.18 * spike) * (i % 2 ? 0.66 : 1);
      const grd = ctx.createLinearGradient(-len, 0, len, 0);
      grd.addColorStop(0, rgb(0));
      grd.addColorStop(0.42, rgb(0.22 * spike));
      grd.addColorStop(0.5, `rgba(255,255,255,${0.5 * spike})`);
      grd.addColorStop(0.58, rgb(0.22 * spike));
      grd.addColorStop(1, rgb(0));
      ctx.fillStyle = grd;
      ctx.fillRect(-len, -0.65, len * 2, 1.3);
    }
    ctx.restore();

    // Photosphere with limb darkening
    ctx.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    const disc = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.04, cx, cy, R);
    disc.addColorStop(0, "rgba(255,255,255,1)");
    disc.addColorStop(0.3, rgb(1));
    disc.addColorStop(0.78, `rgba(${r * 0.82}, ${g * 0.7}, ${b * 0.6}, 1)`);
    disc.addColorStop(1, `rgba(${r * 0.52}, ${g * 0.4}, ${b * 0.32}, 1)`);
    ctx.fillStyle = disc;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Convective granulation — two octaves for a turbulent, filamentary surface
    for (const oct of [
      { n: 130, s: 0.16, a: 0.15 },
      { n: 220, s: 0.06, a: 0.1 },
    ]) {
      for (let i = 0; i < oct.n; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd()) * R;
        const gx = cx + Math.cos(a) * d;
        const gy = cy + Math.sin(a) * d;
        const gr = R * (0.03 + rnd() * oct.s);
        const dark = rnd() > 0.52;
        const cell = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        cell.addColorStop(0, dark ? `rgba(0,0,0,${oct.a})` : `rgba(255,255,255,${oct.a})`);
        cell.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cell;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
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

    // Prominences — magnetic loops arcing off the limb
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const loops = star.cls === "M" || star.cls === "K" ? 4 : 3;
    for (let i = 0; i < loops; i++) {
      const a = rnd() * Math.PI * 2;
      const foot = R * 0.98;
      const span = 0.22 + rnd() * 0.3;
      const hgt = R * (0.16 + rnd() * 0.3);
      const p0 = { x: cx + Math.cos(a - span) * foot, y: cy + Math.sin(a - span) * foot };
      const p1 = { x: cx + Math.cos(a + span) * foot, y: cy + Math.sin(a + span) * foot };
      const apex = {
        x: cx + Math.cos(a) * (foot + hgt * 2),
        y: cy + Math.sin(a) * (foot + hgt * 2),
      };
      ctx.strokeStyle = rgb(0.3);
      ctx.lineWidth = R * 0.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(apex.x, apex.y, p1.x, p1.y);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,0.18)`;
      ctx.lineWidth = R * 0.016;
      ctx.stroke();
    }
    ctx.restore();

    // Chromospheric rim
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = rgb(0.8);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Inner bloom over the whole disc
    ctx.globalCompositeOperation = "lighter";
    const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6);
    bloom.addColorStop(0, rgb(0.3));
    bloom.addColorStop(0.55, rgb(0.09));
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

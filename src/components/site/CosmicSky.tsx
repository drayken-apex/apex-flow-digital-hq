import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";

/**
 * CosmicSky — a living starfield that sits behind the entire site.
 *
 * Scroll tiers:
 *  - 0.00 → 0.15  drifting stars over the deep-black brand background
 *  - 0.12 → 0.60  known constellations fade in, drift, and become interactive
 *  - 0.45 → 1.00  the sky slowly opens into a galaxy / universe
 *
 * Everything is drawn in brand colors (deep black, brushed silver,
 * electric blue) so it reads as the same surface as the site background.
 */

type Star = {
  x: number;
  y: number;
  z: number; // depth 0..1 (parallax + size)
  r: number;
  tw: number; // twinkle phase
  tws: number; // twinkle speed
  hue: 0 | 1 | 2; // 0 silver, 1 ice blue, 2 electric blue
  vx: number;
  vy: number;
};

type Constellation = {
  id: string;
  name: string;
  story: string;
  meaning: string;
  /** anchor in viewport fractions */
  ax: number;
  ay: number;
  scale: number;
  /** normalized points inside a 0..1 box */
  pts: [number, number][];
  edges: [number, number][];
};

const CONSTELLATIONS: Constellation[] = [
  {
    id: "orion",
    name: "Orion",
    story:
      "The hunter — the most recognizable pattern in the winter sky, used for navigation for thousands of years.",
    meaning: "Direction. Every operation needs a fixed point to steer by.",
    ax: 0.18,
    ay: 0.3,
    scale: 0.2,
    pts: [
      [0.1, 0.02],
      [0.78, 0.06],
      [0.36, 0.42],
      [0.5, 0.48],
      [0.64, 0.54],
      [0.14, 0.95],
      [0.86, 0.9],
      [0.44, 0.68],
    ],
    edges: [
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
      [3, 7],
    ],
  },
  {
    id: "ursa-major",
    name: "Ursa Major",
    story:
      "The Big Dipper. Its two outer stars point straight at Polaris — the original 'find north' tool.",
    meaning: "Orientation. Data only matters when it points somewhere.",
    ax: 0.74,
    ay: 0.22,
    scale: 0.22,
    pts: [
      [0.02, 0.5],
      [0.2, 0.62],
      [0.4, 0.66],
      [0.58, 0.55],
      [0.66, 0.3],
      [0.86, 0.16],
      [0.98, 0.36],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    id: "cassiopeia",
    name: "Cassiopeia",
    story: "The queen — a bright W that never sets from northern latitudes.",
    meaning: "Consistency. Systems that run whether or not anyone is watching.",
    ax: 0.5,
    ay: 0.62,
    scale: 0.18,
    pts: [
      [0.02, 0.2],
      [0.26, 0.82],
      [0.5, 0.24],
      [0.74, 0.8],
      [0.98, 0.1],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: "lyra",
    name: "Lyra",
    story: "The harp, anchored by Vega — one of the brightest stars in the sky.",
    meaning: "Signal. One clear source cutting through the noise.",
    ax: 0.28,
    ay: 0.78,
    scale: 0.13,
    pts: [
      [0.5, 0.02],
      [0.2, 0.34],
      [0.78, 0.36],
      [0.28, 0.78],
      [0.72, 0.8],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
  },
  {
    id: "cygnus",
    name: "Cygnus",
    story:
      "The swan, flying down the Milky Way — also called the Northern Cross.",
    meaning: "Flow. Work moving in one direction instead of in circles.",
    ax: 0.84,
    ay: 0.68,
    scale: 0.17,
    pts: [
      [0.5, 0.02],
      [0.5, 0.4],
      [0.5, 0.78],
      [0.5, 0.98],
      [0.08, 0.5],
      [0.92, 0.46],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [4, 1],
      [1, 5],
    ],
  },
  {
    id: "scorpius",
    name: "Scorpius",
    story: "The scorpion, with red Antares at its heart — a summer landmark.",
    meaning: "Precision. A small tail movement decides the outcome.",
    ax: 0.14,
    ay: 0.56,
    scale: 0.19,
    pts: [
      [0.06, 0.08],
      [0.24, 0.2],
      [0.42, 0.34],
      [0.58, 0.5],
      [0.7, 0.68],
      [0.82, 0.86],
      [0.98, 0.76],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  {
    id: "draco",
    name: "Draco",
    story: "The dragon, coiling between the bears around the north celestial pole.",
    meaning: "Scale. Long processes still have to hold their shape.",
    ax: 0.62,
    ay: 0.4,
    scale: 0.24,
    pts: [
      [0.02, 0.86],
      [0.18, 0.64],
      [0.36, 0.72],
      [0.52, 0.5],
      [0.66, 0.3],
      [0.84, 0.22],
      [0.96, 0.06],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
];

const STAR_TINTS = ["232, 238, 248", "168, 200, 244", "96, 156, 255"] as const;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1)));
  return t * t * (3 - 2 * t);
}

type Hotspot = { id: string; name: string; x: number; y: number; alpha: number };

export function CosmicSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);

  const active = useMemo(
    () => CONSTELLATIONS.find((c) => c.id === activeId) ?? null,
    [activeId],
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let raf = 0;
    let running = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let progress = 0;
    let smoothProgress = 0;
    let lastPublish = 0;

    const build = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const density = Math.round((w * h) / 5200);
      const count = Math.max(320, Math.min(1300, density));
      stars = Array.from({ length: count }, () => {
        const z = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          r: 0.35 + z * 1.5,
          tw: Math.random() * Math.PI * 2,
          tws: 0.4 + Math.random() * 1.4,
          hue: (Math.random() < 0.12 ? 2 : Math.random() < 0.4 ? 1 : 0) as 0 | 1 | 2,
          vx: (Math.random() - 0.5) * 0.05 * (0.3 + z),
          vy: (Math.random() - 0.5) * 0.05 * (0.3 + z),
        };
      });
    };

    const readProgress = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / w - 0.5) * 2;
      pointer.ty = (e.clientY / h - 0.5) * 2;
    };

    const drawGalaxy = (t: number, amount: number) => {
      if (amount <= 0.001) return;
      const cx = w * 0.5 + pointer.x * 30;
      const cy = h * (0.52 - smoothProgress * 0.08) + pointer.y * 20;
      const radius = Math.max(w, h) * (0.35 + amount * 0.45);

      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      halo.addColorStop(0, `rgba(120, 170, 255, ${0.16 * amount})`);
      halo.addColorStop(0.4, `rgba(70, 110, 200, ${0.09 * amount})`);
      halo.addColorStop(1, "rgba(8, 10, 18, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // spiral arms
      const arms = 3;
      const spin = reduced ? 0 : t * 0.02;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let a = 0; a < arms; a++) {
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const f = i / 140;
          const ang = spin + (a / arms) * Math.PI * 2 + f * 3.1;
          const rr = f * radius * 0.72;
          const x = cx + Math.cos(ang) * rr;
          const y = cy + Math.sin(ang) * rr * 0.42;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(150, 190, 255, ${0.1 * amount})`;
        ctx.lineWidth = 26;
        ctx.stroke();
        ctx.strokeStyle = `rgba(220, 235, 255, ${0.07 * amount})`;
        ctx.lineWidth = 6;
        ctx.stroke();
      }
      ctx.restore();

      // core
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.16);
      core.addColorStop(0, `rgba(255, 255, 255, ${0.32 * amount})`);
      core.addColorStop(0.5, `rgba(160, 200, 255, ${0.16 * amount})`);
      core.addColorStop(1, "rgba(8, 10, 18, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    };

    const constellationTransform = (c: Constellation, t: number) => {
      const drift = reduced ? 0 : t;
      const seed = c.id.length;
      const box = Math.min(w, h);
      const size = box * c.scale * (1 + smoothProgress * 0.25);
      const ox =
        c.ax * w +
        Math.sin(drift * 0.09 + seed) * box * 0.035 +
        pointer.x * (18 + seed);
      const oy =
        c.ay * h +
        Math.cos(drift * 0.07 + seed * 1.7) * box * 0.03 +
        pointer.y * (14 + seed) -
        smoothProgress * h * 0.06;
      const rot = Math.sin(drift * 0.05 + seed) * 0.06;
      return { ox, oy, size, rot };
    };

    const drawConstellations = (t: number, amount: number, publish: boolean) => {
      const next: Hotspot[] = [];
      for (const c of CONSTELLATIONS) {
        const { ox, oy, size, rot } = constellationTransform(c, t);
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const pts = c.pts.map(([px, py]) => {
          const nx = (px - 0.5) * size;
          const ny = (py - 0.5) * size;
          return [ox + nx * cos - ny * sin, oy + nx * sin + ny * cos] as [number, number];
        });

        const isActive = c.id === activeId;
        const a = Math.min(1, amount * (isActive ? 1.5 : 1));

        if (a > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.lineWidth = isActive ? 1.4 : 0.9;
          ctx.strokeStyle = isActive
            ? `rgba(120, 175, 255, ${0.75 * a})`
            : `rgba(150, 180, 220, ${0.3 * a})`;
          ctx.beginPath();
          for (const [i, j] of c.edges) {
            const p = pts[i];
            const q = pts[j];
            if (!p || !q) continue;
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(q[0], q[1]);
          }
          ctx.stroke();

          for (const [px, py] of pts) {
            const twinkle = 0.7 + Math.sin(t * 1.6 + px * 0.05) * 0.3;
            const rr = (isActive ? 2.6 : 1.9) * twinkle;
            const glow = ctx.createRadialGradient(px, py, 0, px, py, rr * 6);
            glow.addColorStop(0, `rgba(235, 245, 255, ${0.9 * a})`);
            glow.addColorStop(0.35, `rgba(120, 175, 255, ${0.35 * a})`);
            glow.addColorStop(1, "rgba(10, 13, 20, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, rr * 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * a})`;
            ctx.beginPath();
            ctx.arc(px, py, rr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        if (publish) {
          const cxs = pts.reduce((s, p) => s + p[0], 0) / pts.length;
          const cys = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          next.push({ id: c.id, name: c.name, x: cxs, y: cys, alpha: a });
        }
      }
      if (publish) setHotspots(next);
    };

    const frame = (time: number) => {
      if (!running) return;
      const t = time / 1000;
      readProgress();
      smoothProgress += (progress - smoothProgress) * 0.06;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      ctx.clearRect(0, 0, w, h);

      const universe = smoothstep(0.42, 0.98, smoothProgress);
      const constellate =
        smoothstep(0.1, 0.34, smoothProgress) *
        (1 - 0.55 * smoothstep(0.6, 0.92, smoothProgress));

      drawGalaxy(t, universe);

      // stars
      for (const s of stars) {
        if (!reduced) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < -4) s.x = w + 4;
          if (s.x > w + 4) s.x = -4;
          if (s.y < -4) s.y = h + 4;
          if (s.y > h + 4) s.y = -4;
          s.tw += 0.016 * s.tws;
        }
        const px = s.x + pointer.x * (6 + s.z * 26);
        const py = s.y + pointer.y * (5 + s.z * 20) - smoothProgress * (10 + s.z * 90);
        const twinkle = 0.55 + Math.sin(s.tw) * 0.45;
        const alpha = (0.18 + s.z * 0.55) * (0.5 + twinkle * 0.5) * (0.55 + universe * 0.6);
        ctx.fillStyle = `rgba(${STAR_TINTS[s.hue]}, ${Math.min(1, alpha)})`;
        ctx.beginPath();
        ctx.arc(px, py, s.r * (1 + universe * 0.35), 0, Math.PI * 2);
        ctx.fill();
        if (s.z > 0.82) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createRadialGradient(px, py, 0, px, py, s.r * 9);
          g.addColorStop(0, `rgba(${STAR_TINTS[s.hue]}, ${0.28 * twinkle})`);
          g.addColorStop(1, "rgba(10, 13, 20, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, s.r * 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const publish = time - lastPublish > 120;
      if (publish) lastPublish = time;
      drawConstellations(t, constellate, publish);

      raf = requestAnimationFrame(frame);
    };

    build();
    readProgress();
    smoothProgress = progress;
    raf = requestAnimationFrame(frame);

    window.addEventListener("resize", build);
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", build);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [reduced, activeId]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      {/* Interactive constellation markers */}
      <div aria-hidden={hotspots.length === 0} className="pointer-events-none fixed inset-0 z-[5]">
        {hotspots
          .filter((hsp) => hsp.alpha > 0.22)
          .map((hsp) => (
            <button
              key={hsp.id}
              type="button"
              onClick={() => setActiveId((cur) => (cur === hsp.id ? null : hsp.id))}
              style={{ left: hsp.x, top: hsp.y, opacity: Math.min(1, hsp.alpha) }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/30 bg-background/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver-dim backdrop-blur-sm transition-colors hover:border-primary/60 hover:text-silver-bright"
            >
              {hsp.name}
            </button>
          ))}
      </div>

      {active && (
        <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-primary/25 bg-background/85 p-5 backdrop-blur-md">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-primary">
                  Constellation
                </div>
                <h3 className="mt-1 text-lg font-semibold text-silver-bright">{active.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                aria-label="Close constellation details"
                className="rounded-full border border-white/10 p-1.5 text-silver-dim hover:text-silver-bright"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-silver-dim">{active.story}</p>
            <p className="mt-3 text-sm leading-relaxed text-silver">{active.meaning}</p>
          </div>
        </div>
      )}
    </>
  );
}

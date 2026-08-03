import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Expand, Minimize2, Sparkles, Telescope, X } from "lucide-react";
import { CLASS_LABEL, starInfo, type StarInfo } from "@/lib/star-atlas";
import { StarPortrait } from "@/components/site/StarPortrait";

/**
 * CosmicSky — a cinematic, fully interactive sky that lives behind the entire
 * product and can be expanded to take over the whole screen.
 *
 * Layers (back to front):
 *   1. deep-space vignette + drifting nebula fields (pre-rendered, blurred)
 *   2. three parallax star layers with per-star twinkle + diffraction spikes
 *   3. a slowly rotating galaxy that blooms open as you scroll
 *   4. constellations that draw themselves in, drift, and expose individually
 *      clickable star nodes and name chips
 *   5. meteors
 */

type Star = {
  x: number;
  y: number;
  z: number;
  r: number;
  tw: number;
  tws: number;
  tint: 0 | 1 | 2 | 3;
  vx: number;
  vy: number;
  spike: boolean;
};

type Meteor = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  len: number;
};

type StarNode = { n: string; x: number; y: number; mag: number };

type Constellation = {
  id: string;
  name: string;
  latin: string;
  story: string;
  meaning: string;
  ax: number;
  ay: number;
  scale: number;
  stars: StarNode[];
  edges: [number, number][];
};

const CONSTELLATIONS: Constellation[] = [
  {
    id: "orion",
    name: "Orion",
    latin: "The Hunter",
    story:
      "Three belt stars in a perfect line — the most navigated pattern in the winter sky for over four thousand years.",
    meaning: "Direction. An operation without a fixed reference point drifts.",
    ax: 0.17,
    ay: 0.32,
    scale: 0.21,
    stars: [
      { n: "Betelgeuse", x: 0.1, y: 0.03, mag: 1 },
      { n: "Bellatrix", x: 0.78, y: 0.07, mag: 0.75 },
      { n: "Alnitak", x: 0.34, y: 0.43, mag: 0.9 },
      { n: "Alnilam", x: 0.5, y: 0.48, mag: 1 },
      { n: "Mintaka", x: 0.66, y: 0.53, mag: 0.85 },
      { n: "Saiph", x: 0.14, y: 0.95, mag: 0.7 },
      { n: "Rigel", x: 0.88, y: 0.92, mag: 1 },
      { n: "Nair al Saif", x: 0.44, y: 0.7, mag: 0.55 },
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
    latin: "The Great Bear",
    story:
      "The Big Dipper. Its two outer stars point straight at Polaris — the original find-north instrument.",
    meaning: "Orientation. Data only matters when it points somewhere.",
    ax: 0.76,
    ay: 0.2,
    scale: 0.23,
    stars: [
      { n: "Alkaid", x: 0.02, y: 0.5, mag: 0.9 },
      { n: "Mizar", x: 0.2, y: 0.63, mag: 0.85 },
      { n: "Alioth", x: 0.4, y: 0.67, mag: 1 },
      { n: "Megrez", x: 0.58, y: 0.55, mag: 0.55 },
      { n: "Phecda", x: 0.66, y: 0.3, mag: 0.8 },
      { n: "Merak", x: 0.86, y: 0.15, mag: 0.85 },
      { n: "Dubhe", x: 0.98, y: 0.37, mag: 1 },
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
    latin: "The Queen",
    story: "A bright W that never sets from northern latitudes — visible every night of the year.",
    meaning: "Consistency. Systems that run whether or not anyone is watching.",
    ax: 0.49,
    ay: 0.63,
    scale: 0.19,
    stars: [
      { n: "Segin", x: 0.02, y: 0.2, mag: 0.7 },
      { n: "Ruchbah", x: 0.26, y: 0.84, mag: 0.8 },
      { n: "Gamma Cas", x: 0.5, y: 0.24, mag: 1 },
      { n: "Schedar", x: 0.74, y: 0.82, mag: 0.95 },
      { n: "Caph", x: 0.98, y: 0.1, mag: 0.85 },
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
    latin: "The Harp",
    story: "Anchored by Vega — the first star ever photographed, and a former pole star.",
    meaning: "Signal. One clear source cutting through the noise.",
    ax: 0.29,
    ay: 0.8,
    scale: 0.14,
    stars: [
      { n: "Vega", x: 0.5, y: 0.02, mag: 1 },
      { n: "Epsilon Lyrae", x: 0.2, y: 0.34, mag: 0.5 },
      { n: "Zeta Lyrae", x: 0.78, y: 0.36, mag: 0.55 },
      { n: "Sheliak", x: 0.28, y: 0.8, mag: 0.7 },
      { n: "Sulafat", x: 0.72, y: 0.82, mag: 0.75 },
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
    latin: "The Swan",
    story: "Flying straight down the Milky Way — also known as the Northern Cross.",
    meaning: "Flow. Work moving in one direction instead of in circles.",
    ax: 0.85,
    ay: 0.7,
    scale: 0.18,
    stars: [
      { n: "Deneb", x: 0.5, y: 0.02, mag: 1 },
      { n: "Sadr", x: 0.5, y: 0.42, mag: 0.85 },
      { n: "Eta Cygni", x: 0.5, y: 0.78, mag: 0.5 },
      { n: "Albireo", x: 0.5, y: 0.98, mag: 0.8 },
      { n: "Fawaris", x: 0.08, y: 0.5, mag: 0.7 },
      { n: "Gienah", x: 0.92, y: 0.46, mag: 0.75 },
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
    latin: "The Scorpion",
    story: "Red supergiant Antares burns at its heart — a rival to Mars in color and brightness.",
    meaning: "Precision. A small movement at the tail decides the outcome.",
    ax: 0.13,
    ay: 0.58,
    scale: 0.2,
    stars: [
      { n: "Dschubba", x: 0.06, y: 0.08, mag: 0.7 },
      { n: "Acrab", x: 0.24, y: 0.2, mag: 0.75 },
      { n: "Antares", x: 0.42, y: 0.34, mag: 1 },
      { n: "Tau Scorpii", x: 0.58, y: 0.5, mag: 0.6 },
      { n: "Sargas", x: 0.7, y: 0.68, mag: 0.8 },
      { n: "Shaula", x: 0.82, y: 0.88, mag: 0.9 },
      { n: "Lesath", x: 0.98, y: 0.76, mag: 0.65 },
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
    latin: "The Dragon",
    story: "Coiling around the north celestial pole — Thuban was humanity's pole star when the pyramids rose.",
    meaning: "Scale. Long processes still have to hold their shape.",
    ax: 0.62,
    ay: 0.41,
    scale: 0.25,
    stars: [
      { n: "Giausar", x: 0.02, y: 0.86, mag: 0.55 },
      { n: "Thuban", x: 0.18, y: 0.64, mag: 0.8 },
      { n: "Edasich", x: 0.36, y: 0.72, mag: 0.65 },
      { n: "Aldhibah", x: 0.52, y: 0.5, mag: 0.6 },
      { n: "Grumium", x: 0.66, y: 0.3, mag: 0.7 },
      { n: "Eltanin", x: 0.84, y: 0.22, mag: 1 },
      { n: "Rastaban", x: 0.96, y: 0.06, mag: 0.85 },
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

const TINTS = [
  "236, 243, 255", // silver-white
  "186, 212, 250", // ice
  "120, 168, 255", // electric blue
  "255, 226, 198", // warm gold (rare)
] as const;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1)));
  return t * t * (3 - 2 * t);
};

type NodeHit = {
  key: string;
  cid: string;
  name: string;
  starName: string;
  x: number;
  y: number;
  alpha: number;
  mag: number;
  isLabel?: boolean;
};

export function CosmicSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nodes, setNodes] = useState<NodeHit[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeStar, setActiveStar] = useState<string | null>(null);
  const [immersive, setImmersive] = useState(false);
  const [hudOpen, setHudOpen] = useState(false);
  const [reduced, setReduced] = useState(false);

  const activeRef = useRef<string | null>(null);
  const immersiveRef = useRef(false);
  activeRef.current = activeId;
  immersiveRef.current = immersive;

  const active = useMemo(
    () => CONSTELLATIONS.find((c) => c.id === activeId) ?? null,
    [activeId],
  );

  const openConstellation = useCallback((cid: string, starName?: string) => {
    setActiveId((cur) => (cur === cid && !starName ? null : cid));
    setActiveStar(starName ?? null);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!immersive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImmersive(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [immersive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let meteors: Meteor[] = [];
    let nebula: HTMLCanvasElement | null = null;
    let galaxy: HTMLCanvasElement | null = null;
    let galaxyKey = "";
    let raf = 0;
    let running = true;
    let lastPublish = 0;
    let nextMeteor = 2 + Math.random() * 6;
    let clock = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let progress = 0;
    let sp = 0; // smoothed progress
    const reveal = new Map<string, number>();

    const makeNebula = () => {
      const nc = document.createElement("canvas");
      nc.width = Math.max(360, Math.floor(w / 3));
      nc.height = Math.max(240, Math.floor(h / 3));
      const nx = nc.getContext("2d");
      if (!nx) return null;
      const clouds = [
        { c: "70, 110, 210", n: 8, a: 0.16 },
        { c: "36, 74, 150", n: 7, a: 0.14 },
        { c: "150, 120, 220", n: 4, a: 0.07 },
        { c: "20, 140, 170", n: 4, a: 0.07 },
      ];
      nx.globalCompositeOperation = "lighter";
      for (const cl of clouds) {
        for (let i = 0; i < cl.n; i++) {
          const cx = Math.random() * nc.width;
          const cy = Math.random() * nc.height;
          const r = (0.14 + Math.random() * 0.34) * Math.max(nc.width, nc.height);
          const g = nx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, `rgba(${cl.c}, ${cl.a})`);
          g.addColorStop(0.45, `rgba(${cl.c}, ${cl.a * 0.35})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          nx.fillStyle = g;
          nx.beginPath();
          nx.ellipse(cx, cy, r, r * (0.5 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
          nx.fill();
        }
      }
      // subtle grain so the clouds don't read as flat gradients
      const img = nx.getImageData(0, 0, nc.width, nc.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * 12;
        d[i] = Math.max(0, Math.min(255, (d[i] ?? 0) + n));
        d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] ?? 0) + n));
        d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] ?? 0) + n));
      }
      nx.putImageData(img, 0, 0);
      return nc;
    };

    const build = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(420, Math.min(1600, Math.round((w * h) / 3400)));
      stars = Array.from({ length: count }, () => {
        const z = Math.pow(Math.random(), 1.6);
        const roll = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          r: 0.3 + z * 1.7,
          tw: Math.random() * Math.PI * 2,
          tws: 0.3 + Math.random() * 1.6,
          tint: (roll < 0.04 ? 3 : roll < 0.16 ? 2 : roll < 0.46 ? 1 : 0) as 0 | 1 | 2 | 3,
          vx: (Math.random() - 0.5) * 0.045 * (0.3 + z),
          vy: (Math.random() - 0.5) * 0.045 * (0.3 + z),
          spike: z > 0.9 && Math.random() < 0.5,
        };
      });
      nebula = makeNebula();
      const key = `${Math.round(w / 200)}x${Math.round(h / 200)}`;
      if (!galaxy || galaxyKey !== key) {
        galaxy = makeAndromeda();
        galaxyKey = key;
      }
    };

    const readProgress = () => {
      if (immersiveRef.current) {
        progress = 0.72;
        return;
      }
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / w - 0.5) * 2;
      pointer.ty = (e.clientY / h - 0.5) * 2;
    };

    const drawNebula = (amount: number) => {
      if (!nebula) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.35 + amount * 0.45;
      ctx.filter = "blur(26px)";
      const drift = clock * 2.2;
      const ox = Math.sin(clock * 0.05) * 40 + pointer.x * 26 - drift * 0.02;
      const oy = Math.cos(clock * 0.04) * 30 + pointer.y * 20 - sp * 60;
      const scale = 1.18 + amount * 0.14;
      ctx.drawImage(nebula, ox - (w * (scale - 1)) / 2, oy - (h * (scale - 1)) / 2, w * scale, h * scale);
      ctx.restore();
    };

    /**
     * Andromeda (M31) — rendered once into an offscreen sprite at high detail
     * (resolved star populations, tightly wound arms, dust lanes, HII knots),
     * then composited each frame with its true ~77° inclination and slow spin.
     */
    const makeAndromeda = () => {
      const S = Math.floor(Math.min(1500, Math.max(820, Math.max(w, h) * 0.95)));
      const gc = document.createElement("canvas");
      gc.width = S;
      gc.height = S;
      const g = gc.getContext("2d");
      if (!g) return null;
      const c = S / 2;
      const R = S / 2;
      const ARMS = 2;
      const TURNS = 2.55;

      const armPoint = (arm: number, f: number, jitter: number) => {
        const ang = (arm / ARMS) * Math.PI * 2 + f * Math.PI * 2 * TURNS + jitter;
        const rr = (0.15 + f * 0.83) * R * 0.95;
        return { x: c + Math.cos(ang) * rr, y: c + Math.sin(ang) * rr, ang, rr };
      };

      // faint extended halo / outer disc light
      g.globalCompositeOperation = "lighter";
      const halo = g.createRadialGradient(c, c, 0, c, c, R);
      halo.addColorStop(0, "rgba(255, 236, 206, 0.30)");
      halo.addColorStop(0.16, "rgba(214, 208, 218, 0.16)");
      halo.addColorStop(0.5, "rgba(126, 158, 220, 0.085)");
      halo.addColorStop(0.82, "rgba(70, 104, 180, 0.03)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = halo;
      g.beginPath();
      g.arc(c, c, R, 0, Math.PI * 2);
      g.fill();

      // diffuse arm light — broad, blurred sweeps
      for (let a = 0; a < ARMS; a++) {
        for (const pass of [
          { w: R * 0.13, col: "rgba(96, 138, 220, 0.055)", blur: 30 },
          { w: R * 0.05, col: "rgba(178, 206, 250, 0.07)", blur: 12 },
        ]) {
          g.beginPath();
          for (let i = 0; i <= 300; i++) {
            const p = armPoint(a, i / 300, 0);
            if (i === 0) g.moveTo(p.x, p.y);
            else g.lineTo(p.x, p.y);
          }
          g.filter = `blur(${pass.blur}px)`;
          g.strokeStyle = pass.col;
          g.lineWidth = pass.w;
          g.lineCap = "round";
          g.stroke();
          g.filter = "none";
        }
      }

      // resolved stellar population along the arms
      const POP = 22000;
      for (let i = 0; i < POP; i++) {
        const arm = Math.floor(Math.random() * ARMS);
        const f = Math.pow(Math.random(), 0.52);
        const spread = (Math.random() - 0.5) * (0.14 + f * 0.3);
        const p = armPoint(arm, f, spread);
        const warm = 1 - Math.min(1, f * 1.35);
        const col =
          Math.random() < 0.05
            ? "255, 244, 226"
            : warm > 0.55
              ? "255, 226, 192"
              : warm > 0.3
                ? "226, 224, 232"
                : "158, 196, 255";
        const r = 0.28 + Math.random() * 0.85;
        g.fillStyle = `rgba(${col}, ${0.05 + Math.random() * 0.28})`;
        g.beginPath();
        g.arc(p.x, p.y, r, 0, Math.PI * 2);
        g.fill();
      }

      // sparse halo field so the disc dissolves instead of ending
      for (let i = 0; i < 2600; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = R * (0.2 + Math.pow(Math.random(), 0.7) * 0.8);
        g.fillStyle = `rgba(214, 220, 236, ${0.02 + Math.random() * 0.09})`;
        g.beginPath();
        g.arc(c + Math.cos(ang) * rr, c + Math.sin(ang) * rr, 0.3 + Math.random() * 0.5, 0, Math.PI * 2);
        g.fill();
      }

      // HII star-forming knots — Andromeda's signature pink/rose beads
      for (let i = 0; i < 90; i++) {
        const arm = Math.floor(Math.random() * ARMS);
        const f = 0.3 + Math.random() * 0.68;
        const p = armPoint(arm, f, (Math.random() - 0.5) * 0.12);
        const rad = R * (0.012 + Math.random() * 0.022);
        const k = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        k.addColorStop(0, "rgba(255, 196, 214, 0.34)");
        k.addColorStop(0.4, "rgba(226, 140, 190, 0.16)");
        k.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = k;
        g.beginPath();
        g.arc(p.x, p.y, rad, 0, Math.PI * 2);
        g.fill();
      }

      // dust lanes — dark, tightly wound, offset just inside each arm
      g.globalCompositeOperation = "source-over";
      for (let a = 0; a < ARMS; a++) {
        for (const lane of [
          { off: -0.055, w: R * 0.035, alpha: 0.5 },
          { off: 0.075, w: R * 0.022, alpha: 0.32 },
        ]) {
          g.beginPath();
          for (let i = 0; i <= 260; i++) {
            const p = armPoint(a, i / 260, lane.off);
            if (i === 0) g.moveTo(p.x, p.y);
            else g.lineTo(p.x, p.y);
          }
          g.strokeStyle = `rgba(5, 7, 12, ${lane.alpha})`;
          g.lineWidth = lane.w;
          g.filter = "blur(7px)";
          g.lineCap = "round";
          g.stroke();
          g.filter = "none";
        }
      }

      // bulge — dense, warm, slightly boxy nucleus
      g.globalCompositeOperation = "lighter";
      for (const [rad, alpha] of [
        [R * 0.42, 0.1],
        [R * 0.2, 0.2],
        [R * 0.085, 0.42],
        [R * 0.03, 0.75],
      ] as const) {
        const b = g.createRadialGradient(c, c, 0, c, c, rad);
        b.addColorStop(0, `rgba(255, 248, 232, ${alpha})`);
        b.addColorStop(0.4, `rgba(255, 224, 186, ${alpha * 0.5})`);
        b.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = b;
        g.beginPath();
        g.arc(c, c, rad, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 5000; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = R * 0.34 * Math.pow(Math.random(), 1.9);
        g.fillStyle = `rgba(255, 240, 214, ${0.05 + Math.random() * 0.2})`;
        g.beginPath();
        g.arc(c + Math.cos(ang) * rr, c + Math.sin(ang) * rr, 0.3 + Math.random() * 0.6, 0, Math.PI * 2);
        g.fill();
      }

      return gc;
    };

    const drawSatellite = (
      x: number,
      y: number,
      rad: number,
      alpha: number,
      squash: number,
      rot: number,
    ) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, squash);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      g.addColorStop(0, `rgba(255, 246, 226, ${0.5 * alpha})`);
      g.addColorStop(0.3, `rgba(255, 226, 194, ${0.2 * alpha})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawGalaxy = (amount: number) => {
      if (amount <= 0.002 || !galaxy) return;
      const cx = w * 0.5 + pointer.x * 34;
      const cy = h * (0.52 - sp * 0.07) + pointer.y * 24;
      const spread = Math.max(w, h) * (0.72 + amount * 0.86);
      const spin = reduced ? 0 : clock * 0.012;
      const tilt = -0.42 + pointer.x * 0.03;
      const inclination = 0.26 + amount * 0.06 + pointer.y * 0.02; // ~77° inclined disc

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, (0.2 + amount * 0.6) * (immersiveRef.current ? 1.25 : 1));
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.scale(1, inclination);
      ctx.rotate(spin);
      ctx.drawImage(galaxy, -spread / 2, -spread / 2, spread, spread);
      ctx.restore();

      // satellites M32 and M110 riding along the major axis
      const axis = { x: Math.cos(tilt), y: Math.sin(tilt) };
      const perp = { x: -Math.sin(tilt), y: Math.cos(tilt) };
      const d = spread * 0.34;
      drawSatellite(
        cx + axis.x * d * 0.55 + perp.x * d * 0.42,
        cy + axis.y * d * 0.55 + perp.y * d * 0.42,
        spread * 0.035,
        amount,
        1,
        0,
      );
      drawSatellite(
        cx - axis.x * d * 0.62 - perp.x * d * 0.5,
        cy - axis.y * d * 0.62 - perp.y * d * 0.5,
        spread * 0.055,
        amount * 0.8,
        0.55,
        tilt + 0.5,
      );
    };


    const drawStar = (px: number, py: number, s: Star, alpha: number, boost: number) => {
      const tint = TINTS[s.tint];
      ctx.fillStyle = `rgba(${tint}, ${Math.min(1, alpha)})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r * boost, 0, Math.PI * 2);
      ctx.fill();

      if (s.z > 0.78) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(px, py, 0, px, py, s.r * 11);
        g.addColorStop(0, `rgba(${tint}, ${0.3 * alpha})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, s.r * 11, 0, Math.PI * 2);
        ctx.fill();

        if (s.spike) {
          const len = s.r * (9 + Math.sin(s.tw) * 3);
          const grad = ctx.createLinearGradient(px - len, py, px + len, py);
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(0.5, `rgba(${tint}, ${0.32 * alpha})`);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(px - len, py);
          ctx.lineTo(px + len, py);
          ctx.stroke();
          const grad2 = ctx.createLinearGradient(px, py - len, px, py + len);
          grad2.addColorStop(0, "rgba(0,0,0,0)");
          grad2.addColorStop(0.5, `rgba(${tint}, ${0.28 * alpha})`);
          grad2.addColorStop(1, "rgba(0,0,0,0)");
          ctx.strokeStyle = grad2;
          ctx.beginPath();
          ctx.moveTo(px, py - len);
          ctx.lineTo(px, py + len);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const transformOf = (c: Constellation) => {
      const drift = reduced ? 0 : clock;
      const seed = c.id.length + c.name.charCodeAt(0) * 0.01;
      const box = Math.min(w, h);
      const size = box * c.scale * (1 + sp * 0.22) * (immersiveRef.current ? 1.25 : 1);
      const ox =
        c.ax * w + Math.sin(drift * 0.085 + seed) * box * 0.038 + pointer.x * (20 + seed * 2);
      const oy =
        c.ay * h +
        Math.cos(drift * 0.065 + seed * 1.6) * box * 0.032 +
        pointer.y * (16 + seed * 2) -
        (immersiveRef.current ? 0 : sp * h * 0.05);
      const rot = Math.sin(drift * 0.045 + seed) * 0.07;
      return { ox, oy, size, rot };
    };

    const drawConstellations = (amount: number, publish: boolean) => {
      const next: NodeHit[] = [];
      for (const c of CONSTELLATIONS) {
        const isActive = c.id === activeRef.current;
        const target = isActive ? 1 : Math.min(1, amount);
        const cur = reveal.get(c.id) ?? 0;
        const eased = cur + (target - cur) * 0.05;
        reveal.set(c.id, eased);
        const a = eased;

        const { ox, oy, size, rot } = transformOf(c);
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const pts = c.stars.map((s) => {
          const nx = (s.x - 0.5) * size;
          const ny = (s.y - 0.5) * size;
          return [ox + nx * cos - ny * sin, oy + nx * sin + ny * cos] as [number, number];
        });

        if (a > 0.008) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // line draw-in: each edge animates from its first point
          for (const [i, j] of c.edges) {
            const p = pts[i];
            const q = pts[j];
            if (!p || !q) continue;
            const t = Math.min(1, a * 1.25);
            const mx = p[0] + (q[0] - p[0]) * t;
            const my = p[1] + (q[1] - p[1]) * t;
            const grad = ctx.createLinearGradient(p[0], p[1], q[0], q[1]);
            const strong = isActive ? 0.85 : 0.34;
            grad.addColorStop(0, `rgba(150, 195, 255, ${strong * a * 0.25})`);
            grad.addColorStop(0.5, `rgba(190, 220, 255, ${strong * a})`);
            grad.addColorStop(1, `rgba(150, 195, 255, ${strong * a * 0.25})`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = isActive ? 1.5 : 0.85;
            if (isActive) ctx.filter = "blur(0.2px)";
            ctx.beginPath();
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(mx, my);
            ctx.stroke();
            ctx.filter = "none";
          }

          pts.forEach((p, idx) => {
            const meta = c.stars[idx];
            if (!meta) return;
            const twinkle = 0.75 + Math.sin(clock * 1.7 + idx * 1.3) * 0.25;
            const base = (1.6 + meta.mag * 2.4) * twinkle * (isActive ? 1.25 : 1);
            const glow = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], base * 8);
            glow.addColorStop(0, `rgba(255, 255, 255, ${0.85 * a})`);
            glow.addColorStop(0.25, `rgba(150, 200, 255, ${0.4 * a})`);
            glow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p[0], p[1], base * 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${0.95 * a})`;
            ctx.beginPath();
            ctx.arc(p[0], p[1], base * 0.55, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }

        if (publish) {
          const cxs = pts.reduce((s, p) => s + p[0], 0) / pts.length;
          const cys = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          const labelY = Math.min(...pts.map((p) => p[1])) - 26;
          next.push({
            key: `${c.id}-label`,
            cid: c.id,
            name: c.name,
            starName: c.latin,
            x: cxs,
            y: labelY,
            alpha: a,
            mag: 1,
            isLabel: true,
          });
          pts.forEach((p, idx) => {
            const meta = c.stars[idx];
            if (!meta) return;
            next.push({
              key: `${c.id}-${idx}`,
              cid: c.id,
              name: c.name,
              starName: meta.n,
              x: p[0],
              y: p[1],
              alpha: a,
              mag: meta.mag,
            });
          });
        }
      }
      if (publish) setNodes(next);
    };

    const drawMeteors = (dt: number) => {
      if (reduced) return;
      nextMeteor -= dt;
      if (nextMeteor <= 0) {
        nextMeteor = 3 + Math.random() * 9;
        const fromLeft = Math.random() < 0.5;
        const speed = 420 + Math.random() * 420;
        const ang = (Math.PI / 180) * (fromLeft ? 24 + Math.random() * 14 : 150 - Math.random() * 14);
        meteors.push({
          x: fromLeft ? -60 : w + 60,
          y: Math.random() * h * 0.6,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          life: 0,
          max: 1.1 + Math.random() * 0.7,
          len: 90 + Math.random() * 160,
        });
      }
      meteors = meteors.filter((m) => m.life < m.max);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const m of meteors) {
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const fade = Math.sin((m.life / m.max) * Math.PI);
        const nrm = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / nrm) * m.len;
        const ty = m.y - (m.vy / nrm) * m.len;
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, `rgba(255,255,255,${0.75 * fade})`);
        g.addColorStop(0.25, `rgba(160, 205, 255, ${0.35 * fade})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        const head = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 9);
        head.addColorStop(0, `rgba(255,255,255,${0.7 * fade})`);
        head.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = head;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    let prevTime = performance.now();

    const frame = (time: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (time - prevTime) / 1000);
      prevTime = time;
      clock += dt;

      readProgress();
      sp += (progress - sp) * 0.055;
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      ctx.clearRect(0, 0, w, h);

      const universe = smoothstep(0.38, 0.96, sp);
      const constellate = immersiveRef.current
        ? 1
        : smoothstep(0.08, 0.32, sp) * (1 - 0.5 * smoothstep(0.62, 0.95, sp));

      drawNebula(universe);
      drawGalaxy(universe);

      for (const s of stars) {
        if (!reduced) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < -6) s.x = w + 6;
          if (s.x > w + 6) s.x = -6;
          if (s.y < -6) s.y = h + 6;
          if (s.y > h + 6) s.y = -6;
          s.tw += dt * s.tws * 2.2;
        }
        const px = s.x + pointer.x * (7 + s.z * 34);
        const py = s.y + pointer.y * (6 + s.z * 26) - (immersiveRef.current ? 0 : sp * (12 + s.z * 110));
        const twinkle = 0.5 + Math.sin(s.tw) * 0.5;
        const alpha = (0.14 + s.z * 0.62) * (0.45 + twinkle * 0.55) * (0.6 + universe * 0.55);
        drawStar(px, py, s, alpha, 1 + universe * 0.3);
      }

      drawMeteors(dt);

      const publish = time - lastPublish > 90;
      if (publish) lastPublish = time;
      drawConstellations(constellate, publish);

      raf = requestAnimationFrame(frame);
    };

    build();
    readProgress();
    sp = progress;
    raf = requestAnimationFrame(frame);

    window.addEventListener("resize", build);
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", build);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [reduced]);

  const visibleNodes = nodes.filter((n) => n.alpha > 0.18);

  return (
    <>
      {/* Immersive backdrop — the sky takes the whole screen */}
      <div
        className={`fixed inset-0 z-40 bg-[#05070d] transition-opacity duration-700 ${
          immersive ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!immersive}
      />

      <canvas
        ref={canvasRef}
        aria-hidden
        className={`pointer-events-none fixed inset-0 h-full w-full transition-opacity duration-700 ${
          immersive ? "z-40 opacity-100" : "z-0 opacity-100"
        }`}
      />

      {/* Vignette + horizon glow for depth */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 ${immersive ? "z-40" : "z-0"}`}
        style={{
          background:
            "radial-gradient(120% 80% at 50% 30%, rgba(0,0,0,0) 40%, rgba(3,5,10,0.55) 78%, rgba(3,5,10,0.9) 100%)",
        }}
      />

      {/* Individually clickable constellation nodes */}
      <div className={`pointer-events-none fixed inset-0 ${immersive ? "z-50" : "z-30"}`}>
        {visibleNodes.map((n) =>
          n.isLabel ? (
            <button
              key={n.key}
              type="button"
              onClick={() => openConstellation(n.cid)}
              style={{ left: n.x, top: n.y, opacity: Math.min(1, n.alpha) }}
              className={`pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur-md transition-all duration-300 ${
                activeId === n.cid
                  ? "border-primary/70 bg-primary/15 text-silver-bright shadow-[0_0_28px_-6px_oklch(0.62_0.215_252/0.8)]"
                  : "border-white/10 bg-background/50 text-silver-dim hover:border-primary/50 hover:bg-primary/10 hover:text-silver-bright"
              }`}
            >
              {n.name}
            </button>
          ) : (
            <button
              key={n.key}
              type="button"
              title={`${n.starName} · ${n.name}`}
              aria-label={`${n.starName} in ${n.name}`}
              onClick={() => openConstellation(n.cid, n.starName)}
              style={{
                left: n.x,
                top: n.y,
                opacity: Math.min(1, n.alpha),
                width: 14 + n.mag * 12,
                height: 14 + n.mag * 12,
              }}
              className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-200 hover:scale-125"
            >
              <span className="absolute inset-0 rounded-full ring-1 ring-white/0 transition-all duration-300 group-hover:bg-primary/15 group-hover:ring-primary/50 group-hover:shadow-[0_0_24px_-2px_oklch(0.62_0.215_252/0.9)]" />
              <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-background/85 px-2 py-0.5 text-[9px] uppercase tracking-[0.18em] text-silver opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
                {n.starName}
              </span>
            </button>
          ),
        )}
      </div>

      {/* Observatory HUD */}
      <div className={`fixed right-4 bottom-4 flex flex-col items-end gap-2 ${immersive ? "z-50" : "z-30"}`}>
        {hudOpen && (
          <div className="pointer-events-auto w-[19rem] overflow-hidden rounded-2xl border border-white/10 bg-[oklch(0.11_0.012_252/0.72)] shadow-[0_30px_90px_-40px_rgba(0,0,0,0.95)] backdrop-blur-2xl animate-scale-in">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
            <div className="flex items-start justify-between gap-3 px-5 pt-4">
              <div>
                <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.3em] text-primary">
                  <Telescope className="h-3 w-3" />
                  Observatory
                </div>
                <h4 className="mt-1 text-base font-semibold tracking-tight text-silver-bright">
                  Andromeda <span className="text-silver-dim">· M31</span>
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setHudOpen(false)}
                aria-label="Collapse observatory panel"
                className="rounded-full border border-white/10 p-1.5 text-silver-dim transition-colors hover:border-primary/40 hover:text-silver-bright"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-px bg-white/[0.06] px-px">
              {[
                ["Distance", "2.54 Mly"],
                ["Diameter", "152k ly"],
                ["Inclination", "77°"],
              ].map(([k, v]) => (
                <div key={k} className="bg-[oklch(0.11_0.012_252/0.9)] px-3 py-3 text-center">
                  <dt className="text-[8px] uppercase tracking-[0.18em] text-silver-dim">{k}</dt>
                  <dd className="mt-1 text-[11px] font-medium text-silver-bright">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="px-5 py-4">
              <div className="text-[9px] uppercase tracking-[0.24em] text-silver-dim">
                Constellation index
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {CONSTELLATIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openConstellation(c.id)}
                    className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] transition-all duration-300 ${
                      activeId === c.id
                        ? "border-primary/60 bg-primary/15 text-silver-bright shadow-[0_0_22px_-8px_oklch(0.62_0.215_252/0.9)]"
                        : "border-white/10 bg-white/[0.02] text-silver-dim hover:border-primary/40 hover:text-silver-bright"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-white/[0.07] px-5 py-3">
              <button
                type="button"
                onClick={() => setImmersive((v) => !v)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-2 text-[11px] font-medium tracking-wide text-silver-bright transition-all duration-300 hover:border-primary/70 hover:bg-primary/20"
              >
                {immersive ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
                {immersive ? "Exit planetarium" : "Enter planetarium"}
              </button>
              {activeId && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(null);
                    setActiveStar(null);
                  }}
                  className="rounded-full border border-white/10 px-3 py-2 text-[11px] text-silver-dim transition-colors hover:border-primary/40 hover:text-silver-bright"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setHudOpen((v) => !v)}
          className="group pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-[oklch(0.11_0.012_252/0.72)] px-4 py-2 text-xs font-medium text-silver-dim shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)] backdrop-blur-2xl transition-all duration-300 hover:border-primary/50 hover:text-silver-bright"
        >
          <Telescope className="h-3.5 w-3.5 text-primary" />
          {hudOpen ? "Hide sky controls" : "Sky controls"}
        </button>
      </div>


      {/* Detail panel */}
      {active && (
        <div
          className={`fixed inset-x-0 bottom-0 flex justify-center px-4 pb-6 ${immersive ? "z-50" : "z-40"}`}
        >
          <div className="pointer-events-auto w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[oklch(0.11_0.012_252/0.82)] backdrop-blur-xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-primary">
                    <Sparkles className="h-3 w-3" />
                    {active.latin}
                  </div>
                  <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-silver-bright">
                    {active.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(null);
                    setActiveStar(null);
                  }}
                  aria-label="Close constellation details"
                  className="rounded-full border border-white/10 p-2 text-silver-dim transition-colors hover:border-primary/40 hover:text-silver-bright"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-silver-dim">{active.story}</p>
              <p className="mt-3 text-sm leading-relaxed text-silver">{active.meaning}</p>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {active.stars.map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => setActiveStar(activeStar === s.n ? null : s.n)}
                    className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] transition-colors ${
                      activeStar === s.n
                        ? "border-primary/60 bg-primary/15 text-silver-bright"
                        : "border-white/10 bg-white/[0.02] text-silver-dim hover:border-primary/40 hover:text-silver-bright"
                    }`}
                  >
                    {s.n}
                  </button>
                ))}
              </div>

              {/* Per-star record: rendered portrait + description */}
              {activeStar && starInfo(activeStar) && (
                <StarRecord name={activeStar} info={starInfo(activeStar)!} />
              )}

            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * StarRecord — the per-star card inside the constellation panel: a rendered
 * portrait of that exact star plus its physical data and description.
 */
function StarRecord({ name, info }: { name: string; info: StarInfo }) {
  return (
    <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex gap-4">
        <StarPortrait star={info} size={112} />
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.22em] text-primary">{info.bayer}</div>
          <h4 className="mt-1 truncate text-lg font-semibold text-silver-bright">{name}</h4>
          <div className="mt-1 text-xs text-silver-dim">{info.type}</div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            <div className="flex justify-between gap-2">
              <dt className="text-silver-dim">Class</dt>
              <dd className="text-silver-bright">{CLASS_LABEL[info.cls].split(" — ")[0].replace("Class ", "")}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-silver-dim">Temp</dt>
              <dd className="text-silver-bright">{info.kelvin.toLocaleString()} K</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-silver-dim">Distance</dt>
              <dd className="text-silver-bright">{info.ly.toLocaleString()} ly</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-silver-dim">Radius</dt>
              <dd className="text-silver-bright">{info.radius}&nbsp;R☉</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-silver-dim">Magnitude</dt>
              <dd className="text-silver-bright">{info.mag}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-silver-dim">Colour</dt>
              <dd className="truncate text-silver-bright">{CLASS_LABEL[info.cls].split(" — ")[1]}</dd>
            </div>
          </dl>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-silver-dim">{info.desc}</p>
    </div>
  );
}

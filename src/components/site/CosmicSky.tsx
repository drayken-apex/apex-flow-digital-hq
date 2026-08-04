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
  /** Which sky sector this figure belongs to — drives scroll-driven reveal. */
  sector: number;
  stars: StarNode[];
  edges: [number, number][];
};

const CONSTELLATIONS: Constellation[] = [
  {
    id: "orion",
    sector: 2,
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
    sector: 0,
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
    sector: 0,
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
    sector: 1,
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
    sector: 1,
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
    sector: 3,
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
    sector: 2,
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
  {
    id: "cepheus",
    sector: 0,
    name: "Cepheus",
    latin: "The King",
    story:
      "A crooked house beside the Queen, holding the star that becomes our pole star in the year 4000.",
    meaning: "Succession. Build so the next reference point is already in place.",
    ax: 0.12,
    ay: 0.16,
    scale: 0.17,
    stars: [
      { n: "Alderamin", x: 0.1, y: 0.62, mag: 0.85 },
      { n: "Alfirk", x: 0.34, y: 0.3, mag: 0.7 },
      { n: "Errai", x: 0.58, y: 0.04, mag: 0.8 },
      { n: "Zeta Cephei", x: 0.5, y: 0.78, mag: 0.65 },
      { n: "Iota Cephei", x: 0.9, y: 0.5, mag: 0.6 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 4],
      [4, 3],
      [3, 0],
    ],
  },
  {
    id: "aquila",
    sector: 1,
    name: "Aquila",
    latin: "The Eagle",
    story:
      "Altair, sixteen light-years out, spinning once every nine hours — close enough to have been imaged as a disc.",
    meaning: "Speed. Velocity is only useful when the shape holds.",
    ax: 0.54,
    ay: 0.2,
    scale: 0.18,
    stars: [
      { n: "Altair", x: 0.5, y: 0.4, mag: 1 },
      { n: "Tarazed", x: 0.44, y: 0.16, mag: 0.85 },
      { n: "Alshain", x: 0.56, y: 0.62, mag: 0.6 },
      { n: "Deneb el Okab", x: 0.08, y: 0.72, mag: 0.7 },
      { n: "Epsilon Aquilae", x: 0.94, y: 0.24, mag: 0.6 },
    ],
    edges: [
      [1, 0],
      [0, 2],
      [2, 3],
      [1, 4],
    ],
  },
  {
    id: "taurus",
    sector: 2,
    name: "Taurus",
    latin: "The Bull",
    story:
      "Aldebaran's orange eye above the Pleiades — the oldest cluster humans have recorded in art.",
    meaning: "Weight. Momentum you can feel from the ground.",
    ax: 0.1,
    ay: 0.7,
    scale: 0.2,
    stars: [
      { n: "Alcyone", x: 0.04, y: 0.12, mag: 0.75 },
      { n: "Ain", x: 0.4, y: 0.4, mag: 0.6 },
      { n: "Aldebaran", x: 0.5, y: 0.62, mag: 1 },
      { n: "Elnath", x: 0.86, y: 0.1, mag: 0.9 },
      { n: "Tianguan", x: 0.96, y: 0.72, mag: 0.7 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
    ],
  },
  {
    id: "canis-major",
    sector: 2,
    name: "Canis Major",
    latin: "The Great Dog",
    story:
      "Sirius, the brightest star in the sky, with a white dwarf companion packing the Sun into an Earth-sized ball.",
    meaning: "Brightness. Being nearest matters more than being biggest.",
    ax: 0.72,
    ay: 0.76,
    scale: 0.18,
    stars: [
      { n: "Sirius", x: 0.12, y: 0.06, mag: 1 },
      { n: "Mirzam", x: 0.02, y: 0.34, mag: 0.7 },
      { n: "Wezen", x: 0.56, y: 0.6, mag: 0.85 },
      { n: "Adhara", x: 0.36, y: 0.9, mag: 0.9 },
      { n: "Aludra", x: 0.92, y: 0.66, mag: 0.7 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [2, 3],
      [2, 4],
    ],
  },
  {
    id: "sagittarius",
    sector: 3,
    name: "Sagittarius",
    latin: "The Archer",
    story:
      "The Teapot, aimed straight at Sagittarius A* — the four-million-solar-mass black hole at the galaxy's centre.",
    meaning: "Aim. Everything here points at one thing.",
    ax: 0.54,
    ay: 0.66,
    scale: 0.2,
    stars: [
      { n: "Kaus Borealis", x: 0.4, y: 0.08, mag: 0.8 },
      { n: "Kaus Media", x: 0.34, y: 0.42, mag: 0.75 },
      { n: "Kaus Australis", x: 0.28, y: 0.78, mag: 1 },
      { n: "Alnasl", x: 0.02, y: 0.5, mag: 0.7 },
      { n: "Nunki", x: 0.78, y: 0.2, mag: 0.9 },
      { n: "Ascella", x: 0.7, y: 0.66, mag: 0.8 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [0, 4],
      [4, 5],
      [5, 2],
    ],
  },
  {
    id: "leo",
    sector: 4,
    name: "Leo",
    latin: "The Lion",
    story:
      "Regulus spins at a third of its break-up speed, squashed into an egg — the little king of the ecliptic.",
    meaning: "Presence. A pattern people recognise without being told.",
    ax: 0.13,
    ay: 0.26,
    scale: 0.24,
    stars: [
      { n: "Algieba", x: 0.3, y: 0.14, mag: 0.9 },
      { n: "Adhafera", x: 0.16, y: 0.04, mag: 0.6 },
      { n: "Regulus", x: 0.24, y: 0.56, mag: 1 },
      { n: "Zosma", x: 0.68, y: 0.24, mag: 0.75 },
      { n: "Chertan", x: 0.66, y: 0.56, mag: 0.6 },
      { n: "Denebola", x: 0.96, y: 0.34, mag: 0.9 },
    ],
    edges: [
      [1, 0],
      [0, 2],
      [0, 3],
      [3, 4],
      [4, 2],
      [3, 5],
      [4, 5],
    ],
  },
  {
    id: "bootes",
    sector: 4,
    name: "Boötes",
    latin: "The Herdsman",
    story:
      "Arcturus is a halo star crossing the disc at an angle — an older population passing through our neighbourhood.",
    meaning: "Perspective. The outsider's angle usually sees more.",
    ax: 0.66,
    ay: 0.52,
    scale: 0.22,
    stars: [
      { n: "Arcturus", x: 0.34, y: 0.94, mag: 1 },
      { n: "Muphrid", x: 0.04, y: 0.8, mag: 0.65 },
      { n: "Izar", x: 0.62, y: 0.5, mag: 0.8 },
      { n: "Seginus", x: 0.4, y: 0.24, mag: 0.7 },
      { n: "Nekkar", x: 0.72, y: 0.04, mag: 0.6 },
    ],
    edges: [
      [1, 0],
      [0, 2],
      [2, 4],
      [4, 3],
      [3, 0],
    ],
  },
  {
    id: "crux",
    sector: 5,
    name: "Crux",
    latin: "The Southern Cross",
    story:
      "The smallest constellation in the sky, and the one that has guided every southern navigator since the 1500s.",
    meaning: "Economy. Four stars are enough if they are the right four.",
    ax: 0.18,
    ay: 0.6,
    scale: 0.13,
    stars: [
      { n: "Gacrux", x: 0.5, y: 0.02, mag: 0.9 },
      { n: "Imai", x: 0.06, y: 0.44, mag: 0.7 },
      { n: "Mimosa", x: 0.94, y: 0.48, mag: 0.9 },
      { n: "Acrux", x: 0.5, y: 0.98, mag: 1 },
    ],
    edges: [
      [0, 3],
      [1, 2],
    ],
  },
  {
    id: "centaurus",
    sector: 5,
    name: "Centaurus",
    latin: "The Centaur",
    story:
      "Alpha Centauri sits 4.4 light-years away — the nearest star system to ours, with a planet in its habitable zone.",
    meaning: "Proximity. The best opportunity is usually the closest one.",
    ax: 0.44,
    ay: 0.26,
    scale: 0.2,
    stars: [
      { n: "Rigil Kentaurus", x: 0.9, y: 0.9, mag: 1 },
      { n: "Hadar", x: 0.62, y: 0.76, mag: 0.95 },
      { n: "Muhlifain", x: 0.3, y: 0.4, mag: 0.7 },
      { n: "Menkent", x: 0.04, y: 0.08, mag: 0.8 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  {
    id: "carina",
    sector: 5,
    name: "Carina",
    latin: "The Keel",
    story:
      "Canopus, the sky's second brightest star, is the attitude reference nearly every deep-space probe locks onto.",
    meaning: "Calibration. Every system needs one fixed truth to steer by.",
    ax: 0.74,
    ay: 0.7,
    scale: 0.18,
    stars: [
      { n: "Canopus", x: 0.06, y: 0.1, mag: 1 },
      { n: "Miaplacidus", x: 0.42, y: 0.5, mag: 0.85 },
      { n: "Avior", x: 0.72, y: 0.24, mag: 0.8 },
      { n: "Aspidiske", x: 0.94, y: 0.72, mag: 0.75 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
];

/**
 * Sky sectors — the telescope walks a different star system as you scroll.
 * Each sector owns a set of constellations, its own nebula palette, an accent
 * tint applied to field stars, and a real deep-sky readout for the HUD.
 */
type Sector = {
  id: string;
  index: string;
  name: string;
  region: string;
  accent: string;
  clouds: { c: string; n: number; a: number }[];
  stats: [string, string][];
  note: string;
};

const SECTORS: Sector[] = [
  {
    id: "circumpolar",
    index: "I",
    name: "Circumpolar Reach",
    region: "Ursa Major · Cassiopeia · Cepheus",
    accent: "150, 190, 255",
    clouds: [
      { c: "70, 110, 210", n: 8, a: 0.16 },
      { c: "36, 74, 150", n: 7, a: 0.14 },
      { c: "120, 150, 220", n: 4, a: 0.06 },
    ],
    stats: [
      ["Field", "Northern"],
      ["Decl.", "+55° to +75°"],
      ["Seeing", "1.1\u2033"],
    ],
    note: "The stars that never set — a fixed reference the whole sky turns around.",
  },
  {
    id: "summer-triangle",
    index: "II",
    name: "Summer Triangle",
    region: "Lyra · Cygnus · Aquila",
    accent: "170, 226, 255",
    clouds: [
      { c: "26, 132, 168", n: 7, a: 0.15 },
      { c: "48, 96, 190", n: 6, a: 0.13 },
      { c: "150, 120, 220", n: 4, a: 0.08 },
    ],
    stats: [
      ["Field", "Milky Way"],
      ["Decl.", "+30° to +50°"],
      ["Objects", "M57 · NGC 7000"],
    ],
    note: "Vega, Deneb and the great rift — the densest run of star-forming gas we can see.",
  },
  {
    id: "winter-gate",
    index: "III",
    name: "Winter Gate",
    region: "Orion · Taurus · Canis Major",
    accent: "255, 196, 206",
    clouds: [
      { c: "196, 86, 128", n: 6, a: 0.13 },
      { c: "40, 120, 190", n: 6, a: 0.13 },
      { c: "22, 150, 170", n: 4, a: 0.08 },
    ],
    stats: [
      ["Field", "Orion Arm"],
      ["Decl.", "-08° to +65°"],
      ["Objects", "M42 · NGC 2024"],
    ],
    note: "The nearest stellar nursery: 1,300 light-years of hydrogen lit from inside.",
  },
  {
    id: "galactic-core",
    index: "IV",
    name: "Galactic Core",
    region: "Scorpius · Sagittarius",
    accent: "255, 214, 168",
    clouds: [
      { c: "214, 132, 74", n: 6, a: 0.14 },
      { c: "150, 70, 120", n: 5, a: 0.12 },
      { c: "60, 90, 180", n: 5, a: 0.1 },
    ],
    stats: [
      ["Field", "Core"],
      ["Decl.", "-26° to -43°"],
      ["Objects", "M4 · Antares"],
    ],
    note: "Looking straight down the barrel of the galaxy, through 26,000 light-years of dust.",
  },
  {
    id: "zodiacal-run",
    index: "V",
    name: "Zodiacal Run",
    region: "Leo · Boötes",
    accent: "214, 255, 226",
    clouds: [
      { c: "60, 170, 140", n: 7, a: 0.14 },
      { c: "90, 120, 200", n: 6, a: 0.12 },
      { c: "180, 200, 150", n: 4, a: 0.07 },
    ],
    stats: [
      ["Field", "Galactic north"],
      ["Decl.", "+12° to +40°"],
      ["Objects", "M65 · M66 · M13"],
    ],
    note: "Out of the disc entirely — the dust thins and the view opens onto distant galaxies.",
  },
  {
    id: "southern-cross",
    index: "VI",
    name: "Southern Cross",
    region: "Crux · Centaurus · Carina",
    accent: "226, 214, 255",
    clouds: [
      { c: "132, 96, 214", n: 7, a: 0.15 },
      { c: "40, 130, 200", n: 6, a: 0.13 },
      { c: "220, 120, 160", n: 4, a: 0.08 },
    ],
    stats: [
      ["Field", "Southern arm"],
      ["Decl.", "-52° to -70°"],
      ["Objects", "Eta Carinae · Coalsack"],
    ],
    note: "The far end of the walk: our nearest neighbours at 4.4 light-years, framed by the Coalsack.",
  },
];

/** Triangular weight for a sector at a given scroll progress. */
const sectorWeight = (i: number, p: number) => {
  const n = SECTORS.length;
  const centre = (i + 0.5) / n;
  return Math.max(0, 1 - Math.abs(p - centre) * n * 0.92);
};

/** Index of the sector currently dominating the sky. */
const sectorAt = (p: number) =>
  Math.min(SECTORS.length - 1, Math.max(0, Math.floor(p * SECTORS.length)));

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
  const [sector, setSector] = useState(0);
  const [reduced, setReduced] = useState(false);

  const activeRef = useRef<string | null>(null);
  const immersiveRef = useRef(false);
  activeRef.current = activeId;
  immersiveRef.current = immersive;

  const active = useMemo(
    () => CONSTELLATIONS.find((c) => c.id === activeId) ?? null,
    [activeId],
  );

  const field = SECTORS[sector] ?? SECTORS[0]!;

  const gotoSector = useCallback((i: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const centre = ((i + 0.5) / SECTORS.length) * max;
    window.scrollTo({ top: centre, behavior: "smooth" });
  }, []);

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
    let nebulae: (HTMLCanvasElement | null)[] = [];
    let weights: number[] = SECTORS.map(() => 0);
    let galaxy: HTMLCanvasElement | null = null;
    let galaxyBloom: HTMLCanvasElement | null = null;
    let galaxyFringe: HTMLCanvasElement | null = null;
    let galaxyKey = "";

    /** Pre-blur a sprite once so the render loop never touches ctx.filter. */
    const bakeBlur = (src: HTMLCanvasElement, px: number) => {
      const bc = document.createElement("canvas");
      bc.width = src.width;
      bc.height = src.height;
      const g = bc.getContext("2d");
      if (!g) return src;
      g.filter = `blur(${px}px)`;
      g.drawImage(src, 0, 0);
      return bc;
    };
    let raf = 0;
    let running = true;
    let lastPublish = 0;
    let nextMeteor = 2 + Math.random() * 6;
    let clock = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let progress = 0;
    let sp = 0; // smoothed progress
    const reveal = new Map<string, number>();

    const makeNebula = (clouds: { c: string; n: number; a: number }[]) => {
      const nc = document.createElement("canvas");
      nc.width = Math.max(360, Math.floor(w / 3));
      nc.height = Math.max(240, Math.floor(h / 3));
      const nx = nc.getContext("2d");
      if (!nx) return null;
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
      // Blur is baked into the sprites once here — running `ctx.filter` on
      // full-screen draws every frame was costing ~90% of the frame budget.
      nebulae = SECTORS.map((sc) => {
        const n = makeNebula(sc.clouds);
        return n ? bakeBlur(n, 26) : n;
      });
      const key = `${Math.round(w / 200)}x${Math.round(h / 200)}`;
      if (!galaxy || galaxyKey !== key) {
        galaxy = makeAndromeda();
        galaxyBloom = galaxy ? bakeBlur(galaxy, 30) : null;
        galaxyFringe = galaxy ? bakeBlur(galaxy, 8) : null;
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
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const drift = clock * 2.2;
      nebulae.forEach((neb, i) => {
        const wgt = weights[i] ?? 0;
        if (!neb || wgt <= 0.01) return;
        // each sector's cloud deck slides in from its own direction, so the
        // transition reads as travelling to a new field rather than a fade
        const lane = (i - (SECTORS.length - 1) / 2) * 0.5;
        const ox =
          Math.sin(clock * 0.05 + i) * 40 +
          pointer.x * 26 -
          drift * 0.02 +
          (1 - wgt) * lane * w * 0.55;
        const oy =
          Math.cos(clock * 0.04 + i * 0.7) * 30 +
          pointer.y * 20 -
          sp * 60 +
          (1 - wgt) * h * 0.18 * (i % 2 === 0 ? 1 : -1);
        const scale = 1.18 + amount * 0.14 + (1 - wgt) * 0.12;
        ctx.globalAlpha = (0.3 + amount * 0.5) * wgt;
        ctx.drawImage(neb, ox - (w * (scale - 1)) / 2, oy - (h * (scale - 1)) / 2, w * scale, h * scale);
      });
      ctx.restore();
    };

    /**
     * Andromeda (M31) — rendered once into a high-resolution offscreen sprite.
     * Built from a true logarithmic spiral (13° pitch, like M31), with an
     * outer HI ring, flocculent spurs, ~70k resolved stars, OB associations,
     * rose HII knots, globular clusters, layered dust lanes and a boxy bulge.
     */
    const makeAndromeda = () => {
      const S = Math.floor(Math.min(2048, Math.max(1100, Math.max(w, h) * 1.15)));
      const gc = document.createElement("canvas");
      gc.width = S;
      gc.height = S;
      const g = gc.getContext("2d");
      if (!g) return null;
      const c = S / 2;
      const R = S / 2;

      // Logarithmic spiral: r = r0 · e^(b·θ). b = tan(pitch).
      const PITCH = Math.tan((13.5 * Math.PI) / 180);
      const THETA = Math.PI * 2 * 1.35; // sweep per arm
      const R0 = R * 0.135;
      const spiral = (armPhase: number, t: number, jitter: number, radial = 1) => {
        const th = t * THETA;
        const rr = Math.min(R * 0.99, R0 * Math.exp(PITCH * th) * radial);
        const ang = armPhase + th + jitter;
        return { x: c + Math.cos(ang) * rr, y: c + Math.sin(ang) * rr, rr, ang };
      };
      // two grand-design arms plus flocculent spurs offset slightly
      const ARMS = [0, Math.PI, 0.55, Math.PI + 0.62, 1.9, Math.PI + 1.95];
      const ARM_W = [1, 1, 0.42, 0.4, 0.26, 0.24];

      const dot = (x: number, y: number, r: number, col: string) => {
        g.fillStyle = col;
        if (r <= 0.62) {
          g.fillRect(x, y, r * 1.7, r * 1.7);
          return;
        }
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      };

      g.globalCompositeOperation = "lighter";

      // 1 · extended halo + outer disc light
      const halo = g.createRadialGradient(c, c, 0, c, c, R);
      halo.addColorStop(0, "rgba(255, 238, 210, 0.34)");
      halo.addColorStop(0.12, "rgba(255, 224, 186, 0.19)");
      halo.addColorStop(0.34, "rgba(178, 190, 224, 0.10)");
      halo.addColorStop(0.62, "rgba(112, 150, 222, 0.065)");
      halo.addColorStop(0.86, "rgba(64, 100, 186, 0.022)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = halo;
      g.beginPath();
      g.arc(c, c, R, 0, Math.PI * 2);
      g.fill();

      // 2 · diffuse arm luminosity — three blurred passes per arm
      ARMS.forEach((phase, ai) => {
        const wgt = ARM_W[ai] ?? 1;
        for (const pass of [
          { w: R * 0.15 * wgt, col: `rgba(88, 132, 216, ${0.05 * wgt})`, blur: 34 },
          { w: R * 0.062 * wgt, col: `rgba(150, 190, 250, ${0.06 * wgt})`, blur: 15 },
          { w: R * 0.02 * wgt, col: `rgba(214, 234, 255, ${0.05 * wgt})`, blur: 5 },
        ]) {
          g.beginPath();
          for (let i = 0; i <= 340; i++) {
            const p = spiral(phase, i / 340, Math.sin(i * 0.07 + ai) * 0.035);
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
      });

      // 3 · the outer HI / dust ring M31 is famous for
      for (const ring of [
        { r: R * 0.9, w: R * 0.03, a: 0.05 },
        { r: R * 0.74, w: R * 0.045, a: 0.038 },
      ]) {
        g.strokeStyle = `rgba(132, 172, 240, ${ring.a})`;
        g.lineWidth = ring.w;
        g.filter = "blur(16px)";
        g.beginPath();
        g.arc(c, c, ring.r, 0, Math.PI * 2);
        g.stroke();
        g.filter = "none";
      }

      // 4 · resolved stellar population along the arms
      const POP = 70000;
      for (let i = 0; i < POP; i++) {
        const ai = Math.floor(Math.random() * ARMS.length);
        const phase = ARMS[ai] ?? 0;
        const wgt = ARM_W[ai] ?? 1;
        if (Math.random() > 0.35 + wgt * 0.65) continue;
        const t = Math.pow(Math.random(), 0.62);
        const spread = (Math.random() - 0.5) * (0.1 + t * 0.34);
        const p = spiral(phase, t, spread, 1 + (Math.random() - 0.5) * 0.06);
        const warm = 1 - Math.min(1, (p.rr / R) * 1.5);
        const roll = Math.random();
        const col =
          roll < 0.035
            ? "255, 250, 236"
            : warm > 0.6
              ? "255, 222, 184"
              : warm > 0.32
                ? "232, 230, 238"
                : roll < 0.6
                  ? "168, 202, 255"
                  : "202, 224, 255";
        dot(p.x, p.y, 0.24 + Math.random() * 0.8, `rgba(${col}, ${0.045 + Math.random() * 0.3})`);
      }

      // 5 · OB associations — hot blue clumps of young stars
      for (let i = 0; i < 190; i++) {
        const ai = Math.floor(Math.random() * ARMS.length);
        const p = spiral(ARMS[ai] ?? 0, 0.22 + Math.random() * 0.76, (Math.random() - 0.5) * 0.09);
        const rad = R * (0.008 + Math.random() * 0.018);
        const kg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 2.4);
        kg.addColorStop(0, "rgba(196, 224, 255, 0.20)");
        kg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = kg;
        g.beginPath();
        g.arc(p.x, p.y, rad * 2.4, 0, Math.PI * 2);
        g.fill();
        for (let k = 0; k < 26; k++) {
          const a2 = Math.random() * Math.PI * 2;
          const rr = rad * Math.pow(Math.random(), 0.6);
          dot(
            p.x + Math.cos(a2) * rr,
            p.y + Math.sin(a2) * rr,
            0.3 + Math.random() * 0.8,
            `rgba(214, 234, 255, ${0.16 + Math.random() * 0.4})`,
          );
        }
      }

      // 6 · HII star-forming knots — Andromeda's signature rose beads
      for (let i = 0; i < 150; i++) {
        const ai = Math.floor(Math.random() * ARMS.length);
        const p = spiral(ARMS[ai] ?? 0, 0.24 + Math.random() * 0.74, (Math.random() - 0.5) * 0.1);
        const rad = R * (0.009 + Math.random() * 0.024);
        const k = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        k.addColorStop(0, "rgba(255, 198, 216, 0.34)");
        k.addColorStop(0.35, "rgba(232, 138, 186, 0.17)");
        k.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = k;
        g.beginPath();
        g.arc(p.x, p.y, rad, 0, Math.PI * 2);
        g.fill();
      }

      // 7 · sparse halo field + globular clusters so the disc dissolves
      for (let i = 0; i < 6000; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = R * (0.18 + Math.pow(Math.random(), 0.62) * 0.82);
        dot(
          c + Math.cos(ang) * rr,
          c + Math.sin(ang) * rr,
          0.24 + Math.random() * 0.46,
          `rgba(220, 226, 240, ${0.018 + Math.random() * 0.085})`,
        );
      }
      for (let i = 0; i < 46; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = R * (0.3 + Math.random() * 0.68);
        const x = c + Math.cos(ang) * rr;
        const y = c + Math.sin(ang) * rr;
        const rad = R * (0.004 + Math.random() * 0.006);
        const cg = g.createRadialGradient(x, y, 0, x, y, rad);
        cg.addColorStop(0, "rgba(255, 240, 214, 0.42)");
        cg.addColorStop(0.5, "rgba(255, 226, 190, 0.12)");
        cg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = cg;
        g.beginPath();
        g.arc(x, y, rad, 0, Math.PI * 2);
        g.fill();
      }

      // 8 · dust lanes — dark, tightly wound, just inside each grand arm
      g.globalCompositeOperation = "source-over";
      for (const phase of [0, Math.PI]) {
        for (const lane of [
          { off: -0.075, w: R * 0.038, alpha: 0.55, blur: 9 },
          { off: 0.055, w: R * 0.026, alpha: 0.38, blur: 7 },
          { off: -0.2, w: R * 0.018, alpha: 0.24, blur: 6 },
        ]) {
          g.beginPath();
          for (let i = 0; i <= 300; i++) {
            const p = spiral(phase, i / 300, lane.off + Math.sin(i * 0.05) * 0.012);
            if (i === 0) g.moveTo(p.x, p.y);
            else g.lineTo(p.x, p.y);
          }
          g.strokeStyle = `rgba(4, 6, 11, ${lane.alpha})`;
          g.lineWidth = lane.w;
          g.filter = `blur(${lane.blur}px)`;
          g.lineCap = "round";
          g.stroke();
          g.filter = "none";
        }
      }

      // 9 · bulge — dense, warm, slightly boxy nucleus
      g.globalCompositeOperation = "lighter";
      for (const [rad, alpha] of [
        [R * 0.46, 0.085],
        [R * 0.24, 0.17],
        [R * 0.1, 0.4],
        [R * 0.034, 0.8],
      ] as const) {
        const b = g.createRadialGradient(c, c, 0, c, c, rad);
        b.addColorStop(0, `rgba(255, 250, 236, ${alpha})`);
        b.addColorStop(0.38, `rgba(255, 226, 188, ${alpha * 0.52})`);
        b.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = b;
        g.save();
        g.translate(c, c);
        g.scale(1, 0.86);
        g.beginPath();
        g.arc(0, 0, rad, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      for (let i = 0; i < 16000; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = R * 0.36 * Math.pow(Math.random(), 2.1);
        dot(
          c + Math.cos(ang) * rr,
          c + Math.sin(ang) * rr * 0.88,
          0.24 + Math.random() * 0.6,
          `rgba(255, 242, 218, ${0.045 + Math.random() * 0.22})`,
        );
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
      for (const [f, a] of [
        [1, 0.34],
        [0.42, 0.4],
        [0.12, 0.6],
      ] as const) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad * f);
        g.addColorStop(0, `rgba(255, 248, 232, ${a * alpha})`);
        g.addColorStop(0.35, `rgba(255, 228, 196, ${a * 0.4 * alpha})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rad * f, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawGalaxy = (amount: number) => {
      if (amount <= 0.002 || !galaxy) return;
      const cx = w * 0.5 + pointer.x * 34;
      const cy = h * (0.52 - sp * 0.07) + pointer.y * 24;
      const spread = Math.max(w, h) * (0.78 + amount * 0.92);
      const spin = reduced ? 0 : clock * 0.012;
      const tilt = -0.42 + pointer.x * 0.03;
      const inclination = 0.26 + amount * 0.06 + pointer.y * 0.02; // ~77° inclined disc
      const alpha = Math.min(1, (0.2 + amount * 0.62) * (immersiveRef.current ? 1.3 : 1));

      const place = (scale: number, a: number, sprite: HTMLCanvasElement, hue?: string) => {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = a;
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.scale(1, inclination);
        ctx.rotate(spin);
        const s = spread * scale;
        ctx.drawImage(sprite, -s / 2, -s / 2, s, s);
        if (hue) {
          ctx.globalCompositeOperation = "color-dodge";
          ctx.globalAlpha = a * 0.18;
          ctx.fillStyle = hue;
          ctx.fillRect(-s / 2, -s / 2, s, s);
        }
        ctx.restore();
      };

      // wide atmospheric bloom → chromatic fringe → crisp core plate
      place(1.06, alpha * 0.34, galaxyBloom ?? galaxy);
      place(1.002, alpha * 0.22, galaxyFringe ?? galaxy, "rgba(90, 140, 255, 0.5)");
      place(1, alpha, galaxy);

      // nucleus flare + anamorphic streak (cinematic lens signature)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const flare = ctx.createRadialGradient(cx, cy, 0, cx, cy, spread * 0.1);
      flare.addColorStop(0, `rgba(255, 252, 240, ${0.5 * amount})`);
      flare.addColorStop(0.22, `rgba(255, 226, 186, ${0.16 * amount})`);
      flare.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(cx, cy, spread * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      const len = spread * 0.5;
      const streak = ctx.createLinearGradient(-len, 0, len, 0);
      streak.addColorStop(0, "rgba(0,0,0,0)");
      streak.addColorStop(0.35, `rgba(140, 190, 255, ${0.1 * amount})`);
      streak.addColorStop(0.5, `rgba(226, 240, 255, ${0.22 * amount})`);
      streak.addColorStop(0.65, `rgba(140, 190, 255, ${0.1 * amount})`);
      streak.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = streak;
      ctx.fillRect(-len, -spread * 0.004, len * 2, spread * 0.008);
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


    let accent = SECTORS[0]?.accent ?? "180, 210, 255";

    const drawStar = (px: number, py: number, s: Star, alpha: number, boost: number) => {
      const tint = TINTS[s.tint];
      const rad = s.r * boost;

      // core with a hot white centre so bright stars read as light, not dots
      ctx.fillStyle = `rgba(${tint}, ${Math.min(1, alpha)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
      if (s.z > 0.55) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 0.9)})`;
        ctx.beginPath();
        ctx.arc(px, py, rad * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.z > 0.7) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // two-stage bloom: tight airy disc + wide atmospheric halo
        const inner = ctx.createRadialGradient(px, py, 0, px, py, rad * 4);
        inner.addColorStop(0, `rgba(255,255,255,${0.42 * alpha})`);
        inner.addColorStop(0.5, `rgba(${tint}, ${0.22 * alpha})`);
        inner.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.arc(px, py, rad * 4, 0, Math.PI * 2);
        ctx.fill();

        const outer = ctx.createRadialGradient(px, py, 0, px, py, rad * 13);
        outer.addColorStop(0, `rgba(${accent}, ${0.26 * alpha})`);
        outer.addColorStop(0.45, `rgba(${accent}, ${0.08 * alpha})`);
        outer.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.arc(px, py, rad * 13, 0, Math.PI * 2);
        ctx.fill();

        if (s.spike) {
          // six-point diffraction cross, animated on the twinkle phase
          const breathe = 9 + Math.sin(s.tw) * 3.4;
          const len = rad * breathe;
          const spikes = [0, Math.PI / 3, (2 * Math.PI) / 3];
          ctx.lineCap = "round";
          spikes.forEach((ang, i) => {
            const dx = Math.cos(ang) * len;
            const dy = Math.sin(ang) * len;
            const grad = ctx.createLinearGradient(px - dx, py - dy, px + dx, py + dy);
            const a = (i === 0 ? 0.34 : 0.2) * alpha;
            grad.addColorStop(0, "rgba(0,0,0,0)");
            grad.addColorStop(0.42, `rgba(${tint}, ${a * 0.5})`);
            grad.addColorStop(0.5, `rgba(255,255,255,${a})`);
            grad.addColorStop(0.58, `rgba(${tint}, ${a * 0.5})`);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.strokeStyle = grad;
            ctx.lineWidth = i === 0 ? 0.9 : 0.6;
            ctx.beginPath();
            ctx.moveTo(px - dx, py - dy);
            ctx.lineTo(px + dx, py + dy);
            ctx.stroke();
          });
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
        const inField = immersiveRef.current ? 1 : (weights[c.sector] ?? 0);
        // off-field figures stay as faint ghosts; the current sector resolves
        const target = isActive ? 1 : Math.min(1, amount) * (0.07 + 0.93 * inField);
        const cur = reveal.get(c.id) ?? 0;
        // frame-rate independent: figures hand off in ~0.4s no matter the fps
        const eased = cur + (target - cur) * (1 - Math.exp(-7 * frameDt));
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

            // wide atmospheric bloom
            const glow = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], base * 11);
            glow.addColorStop(0, `rgba(255, 255, 255, ${0.6 * a})`);
            glow.addColorStop(0.18, `rgba(186, 220, 255, ${0.34 * a})`);
            glow.addColorStop(0.55, `rgba(96, 156, 255, ${0.12 * a})`);
            glow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p[0], p[1], base * 11, 0, Math.PI * 2);
            ctx.fill();

            // diffraction cross — four blades, brighter on the active figure
            const len = base * (isActive ? 9 : 6.2);
            ctx.lineCap = "round";
            for (const ang of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
              const dx = Math.cos(ang) * len * (Math.abs(ang) === Math.PI / 4 ? 0.55 : 1);
              const dy = Math.sin(ang) * len * (Math.abs(ang) === Math.PI / 4 ? 0.55 : 1);
              const gr = ctx.createLinearGradient(p[0] - dx, p[1] - dy, p[0] + dx, p[1] + dy);
              const aa = (Math.abs(ang) === Math.PI / 4 ? 0.24 : 0.45) * a * (isActive ? 1.3 : 1);
              gr.addColorStop(0, "rgba(0,0,0,0)");
              gr.addColorStop(0.5, `rgba(226, 240, 255, ${aa})`);
              gr.addColorStop(1, "rgba(0,0,0,0)");
              ctx.strokeStyle = gr;
              ctx.lineWidth = isActive ? 1.1 : 0.8;
              ctx.beginPath();
              ctx.moveTo(p[0] - dx, p[1] - dy);
              ctx.lineTo(p[0] + dx, p[1] + dy);
              ctx.stroke();
            }

            // resolved airy disc: soft rim + hot white core
            const disc = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], base * 1.9);
            disc.addColorStop(0, `rgba(255,255,255,${0.98 * a})`);
            disc.addColorStop(0.42, `rgba(236, 246, 255, ${0.6 * a})`);
            disc.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = disc;
            ctx.beginPath();
            ctx.arc(p[0], p[1], base * 1.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${0.98 * a})`;
            ctx.beginPath();
            ctx.arc(p[0], p[1], base * 0.5, 0, Math.PI * 2);
            ctx.fill();

            // slow halo ring on the active constellation — instrumentation feel
            if (isActive) {
              ctx.strokeStyle = `rgba(150, 200, 255, ${0.28 * a})`;
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.arc(p[0], p[1], base * (4 + Math.sin(clock * 0.9 + idx) * 0.5), 0, Math.PI * 2);
              ctx.stroke();
            }
          });
          ctx.restore();
        }

        if (publish) {
          const cxs = pts.reduce((s, p) => s + p[0], 0) / pts.length;
          const cys = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          const rawY = Math.min(...pts.map((p) => p[1])) - 30;
          // keep the name plate fully on screen — never clipped by an edge
          const padX = Math.min(120, w * 0.3);
          const labelX = Math.max(padX, Math.min(w - padX, cxs));
          const labelY = Math.max(84, Math.min(h - 120, rawY < 84 ? cys + 34 : rawY));
          // only the figures belonging to the sector currently in view get named,
          // so the plates hand off as you scroll instead of piling up
          if (isActive || inField > 0.22) {
            next.push({
              key: `${c.id}-label`,
              cid: c.id,
              name: c.name,
              starName: c.latin,
              x: labelX,
              y: labelY,
              alpha: a,
              mag: 1,
              isLabel: true,
            });
          }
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
    let frameDt = 1 / 60;

    const frame = (time: number) => {
      if (!running) return;
      const elapsed = Math.min(0.4, (time - prevTime) / 1000);
      const dt = Math.min(0.05, elapsed);
      prevTime = time;
      clock += dt;

      readProgress();
      frameDt = elapsed;
      const kSp = 1 - Math.exp(-5.5 * elapsed);
      const kPt = 1 - Math.exp(-2.8 * elapsed);
      sp += (progress - sp) * kSp;
      pointer.x += (pointer.tx - pointer.x) * kPt;
      pointer.y += (pointer.ty - pointer.y) * kPt;

      ctx.clearRect(0, 0, w, h);

      weights = SECTORS.map((_, i) =>
        immersiveRef.current ? (i === 1 ? 1 : 0.25) : sectorWeight(i, sp),
      );
      const dom = immersiveRef.current ? 1 : sectorAt(sp);
      accent = SECTORS[dom]?.accent ?? accent;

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
      if (publish) {
        lastPublish = time;
        setSector((cur) => (cur === dom ? cur : dom));
      }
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

      {/* Legibility veil — sits between the sky and page content so bright
          fields (Andromeda, galactic core) never wash out typography */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 transition-opacity duration-700 ${
          immersive ? "z-0 opacity-0" : "z-[5] opacity-100"
        }`}
        style={{
          background:
            "linear-gradient(to bottom, rgba(3,5,10,0.42) 0%, rgba(3,5,10,0.58) 45%, rgba(3,5,10,0.5) 100%)",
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
              className={`pointer-events-auto group absolute hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-[14px] border px-3.5 py-1.5 text-left backdrop-blur-xl transition-all duration-300 hover:-translate-y-[calc(50%+1px)] sm:block ${
                activeId === n.cid
                  ? "border-primary/70 bg-[oklch(0.16_0.03_252/0.78)] shadow-[0_0_34px_-8px_oklch(0.62_0.215_252/0.9),inset_0_1px_0_oklch(0.9_0.02_250/0.25)]"
                  : "border-white/12 bg-[oklch(0.11_0.012_252/0.62)] shadow-[0_18px_40px_-28px_rgba(0,0,0,0.9),inset_0_1px_0_oklch(0.9_0.02_250/0.14)] hover:border-primary/50"
              }`}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-70"
              />
              <span
                className={`block text-[10px] font-semibold uppercase leading-none tracking-[0.24em] [margin-right:-0.24em] transition-colors ${
                  activeId === n.cid ? "text-silver-bright" : "text-silver group-hover:text-silver-bright"
                }`}
              >
                {n.name}
              </span>
              <span className="mt-1 block font-mono text-[8px] uppercase leading-none tracking-[0.2em] [margin-right:-0.2em] text-silver-dim">
                {n.starName}
              </span>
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
              <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/12 bg-[oklch(0.11_0.012_252/0.9)] px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-silver-bright opacity-0 shadow-[0_10px_28px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl transition-opacity duration-200 group-hover:opacity-100">
                {n.starName}
              </span>
            </button>
          ),
        )}
      </div>

      {/* Field readout — updates as the sky walks between star systems */}
      <div
        className={`pointer-events-none fixed bottom-5 left-4 hidden sm:block ${
          immersive ? "z-50" : "z-30"
        }`}
      >

        <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[oklch(0.11_0.012_252/0.66)] px-4 py-2.5 shadow-[0_26px_70px_-40px_rgba(0,0,0,0.95),inset_0_1px_0_oklch(0.9_0.02_250/0.16)] backdrop-blur-2xl">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
          />
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-primary">
              Field {field.index}
            </span>
            <span className="text-[11px] font-medium tracking-tight text-silver-bright">
              {field.name}
            </span>
          </div>
          <div className="mt-1 text-[9px] uppercase tracking-[0.2em] text-silver-dim">
            {field.region}
          </div>
          <div className="mt-2 flex gap-1">
            {SECTORS.map((sc, i) => (
              <span
                key={sc.id}
                className={`h-px transition-all duration-500 ${
                  i === sector ? "w-8 bg-primary shadow-[0_0_10px_oklch(0.62_0.215_252/0.9)]" : "w-5 bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>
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
                  {field.name}{" "}
                  <span className="text-silver-dim">· Field {field.index}</span>
                </h4>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-silver-dim">
                  {field.region}
                </p>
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
              {field.stats.map(([k, v]) => (
                <div key={k} className="bg-[oklch(0.11_0.012_252/0.9)] px-3 py-3 text-center">
                  <dt className="text-[8px] uppercase tracking-[0.18em] text-silver-dim">{k}</dt>
                  <dd className="mt-1 text-[11px] font-medium text-silver-bright">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="px-5 pt-4">
              <div className="text-[9px] uppercase tracking-[0.24em] text-silver-dim">
                Sky sectors
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                {SECTORS.map((sc, i) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => gotoSector(i)}
                    title={`${sc.name} — ${sc.region}`}
                    className={`rounded-lg border px-1 py-1.5 text-[10px] font-semibold tracking-[0.14em] transition-all duration-300 ${
                      i === sector
                        ? "border-primary/60 bg-primary/15 text-silver-bright shadow-[0_0_22px_-8px_oklch(0.62_0.215_252/0.9)]"
                        : "border-white/10 bg-white/[0.02] text-silver-dim hover:border-primary/40 hover:text-silver-bright"
                    }`}
                  >
                    {sc.index}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-silver-dim">{field.note}</p>
            </div>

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
                        : c.sector === sector
                          ? "border-primary/25 bg-white/[0.04] text-silver hover:border-primary/40 hover:text-silver-bright"
                          : "border-white/10 bg-white/[0.02] text-silver-dim/70 hover:border-primary/40 hover:text-silver-bright"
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

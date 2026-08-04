/**
 * Star atlas — one record per clickable node in the planetarium.
 * Each entry drives a procedurally rendered "portrait" (spectral colour,
 * corona, granulation, diffraction spikes) plus a real description, so no
 * star in the sky is anonymous.
 */

export type StarClass = "O" | "B" | "A" | "F" | "G" | "K" | "M";

export type StarInfo = {
  /** Bayer / catalogue designation */
  bayer: string;
  /** Spectral class letter — drives portrait colour */
  cls: StarClass;
  /** Effective surface temperature, kelvin */
  kelvin: number;
  /** Apparent visual magnitude */
  mag: number;
  /** Distance in light-years */
  ly: number;
  /** Radius in solar radii — drives portrait disc size */
  radius: number;
  /** Short type label, e.g. "Red supergiant" */
  type: string;
  /** Description shown in the detail panel */
  desc: string;
};

/** Photospheric colour per spectral class (rgb triplets). */
export const CLASS_RGB: Record<StarClass, [number, number, number]> = {
  O: [155, 185, 255],
  B: [176, 205, 255],
  A: [219, 232, 255],
  F: [246, 246, 240],
  G: [255, 238, 196],
  K: [255, 205, 148],
  M: [255, 150, 106],
};

export const CLASS_LABEL: Record<StarClass, string> = {
  O: "Class O — blue",
  B: "Class B — blue-white",
  A: "Class A — white",
  F: "Class F — yellow-white",
  G: "Class G — yellow",
  K: "Class K — orange",
  M: "Class M — red",
};

export const STAR_ATLAS: Record<string, StarInfo> = {
  // ── Orion ────────────────────────────────────────────────────────────────
  Betelgeuse: {
    bayer: "Alpha Orionis",
    cls: "M",
    kelvin: 3600,
    mag: 0.5,
    ly: 548,
    radius: 764,
    type: "Red supergiant",
    desc: "Orion's shoulder, and one of the largest stars visible to the naked eye — dropped into our solar system it would swallow the orbit of Jupiter. It pulses irregularly and dimmed dramatically in 2019 when it ejected a cloud of its own dust.",
  },
  Bellatrix: {
    bayer: "Gamma Orionis",
    cls: "B",
    kelvin: 21800,
    mag: 1.64,
    ly: 250,
    radius: 5.75,
    type: "Blue giant",
    desc: "The 'Amazon Star' marking Orion's other shoulder. Only about 25 million years old, it burns roughly 6,400 times brighter than the Sun and is already on its way to becoming a red giant.",
  },
  Alnitak: {
    bayer: "Zeta Orionis",
    cls: "O",
    kelvin: 29500,
    mag: 1.77,
    ly: 1260,
    radius: 20,
    type: "Blue supergiant (triple)",
    desc: "The easternmost belt star and the brightest class-O star in the sky. It is really a triple system, and its ultraviolet flood is what lights up the Flame Nebula beside it.",
  },
  Alnilam: {
    bayer: "Epsilon Orionis",
    cls: "B",
    kelvin: 27000,
    mag: 1.69,
    ly: 1975,
    radius: 32,
    type: "Blue supergiant",
    desc: "The centre of the belt and a navigation staple. Roughly 375,000 times more luminous than the Sun, it is losing mass in a fierce stellar wind and is expected to end as a supernova.",
  },
  Mintaka: {
    bayer: "Delta Orionis",
    cls: "O",
    kelvin: 29500,
    mag: 2.23,
    ly: 1200,
    radius: 16.5,
    type: "Eclipsing multiple",
    desc: "The westernmost belt star, sitting almost exactly on the celestial equator — it rises due east from anywhere on Earth. Its components eclipse each other every 5.7 days.",
  },
  Saiph: {
    bayer: "Kappa Orionis",
    cls: "B",
    kelvin: 26500,
    mag: 2.06,
    ly: 650,
    radius: 22,
    type: "Blue supergiant",
    desc: "Orion's right knee. It is intrinsically as bright as Rigel, but most of its output pours out in ultraviolet light our eyes cannot see, so it looks fainter than it truly is.",
  },
  Rigel: {
    bayer: "Beta Orionis",
    cls: "B",
    kelvin: 12100,
    mag: 0.13,
    ly: 860,
    radius: 78.9,
    type: "Blue supergiant",
    desc: "The brightest star in Orion and the seventh brightest in the night sky — about 120,000 Suns of luminosity. Its light is the main illumination source for the Witch Head Nebula.",
  },
  "Nair al Saif": {
    bayer: "Iota Orionis",
    cls: "O",
    kelvin: 32500,
    mag: 2.77,
    ly: 1300,
    radius: 15,
    type: "Blue giant binary",
    desc: "The 'bright one of the sword', anchoring the tip of Orion's sword below the belt. Its two hot stars swing around each other on a wildly elliptical 29-day orbit, colliding their stellar winds into X-ray flares.",
  },

  // ── Ursa Major ───────────────────────────────────────────────────────────
  Alkaid: {
    bayer: "Eta Ursae Majoris",
    cls: "B",
    kelvin: 16800,
    mag: 1.86,
    ly: 104,
    radius: 3.4,
    type: "Blue main-sequence",
    desc: "The end of the Dipper's handle and the hottest of the seven. Unlike most of the pattern it is not part of the Ursa Major moving group — it just happens to line up from our vantage point.",
  },
  Mizar: {
    bayer: "Zeta Ursae Majoris",
    cls: "A",
    kelvin: 9000,
    mag: 2.23,
    ly: 82.9,
    radius: 2.4,
    type: "Quadruple system",
    desc: "The classic eyesight test: its faint companion Alcor sits a fingertip away. Mizar was the first star ever photographed as a double and is actually four stars in two close pairs.",
  },
  Alioth: {
    bayer: "Epsilon Ursae Majoris",
    cls: "A",
    kelvin: 9020,
    mag: 1.77,
    ly: 82.6,
    radius: 4.14,
    type: "White main-sequence",
    desc: "The brightest star in Ursa Major and one of the 57 navigational stars. Strange chemical patches drift across its surface as it rotates, making its spectrum shift on a 5.1-day cycle.",
  },
  Megrez: {
    bayer: "Delta Ursae Majoris",
    cls: "A",
    kelvin: 9480,
    mag: 3.31,
    ly: 80.5,
    radius: 1.4,
    type: "White main-sequence",
    desc: "The faintest of the Big Dipper's seven, joining the handle to the bowl. Its name means 'root of the tail', and a warm dust disc has been detected orbiting it.",
  },
  Phecda: {
    bayer: "Gamma Ursae Majoris",
    cls: "A",
    kelvin: 9355,
    mag: 2.43,
    ly: 83.2,
    radius: 3.04,
    type: "White main-sequence",
    desc: "The bottom-inner corner of the bowl. It spins fast enough to flatten itself slightly and is wrapped in a thin shell of gas thrown off by that rotation.",
  },
  Merak: {
    bayer: "Beta Ursae Majoris",
    cls: "A",
    kelvin: 9480,
    mag: 2.37,
    ly: 79.7,
    radius: 3.02,
    type: "White main-sequence",
    desc: "The lower pointer star of the bowl. It radiates far more infrared than it should, evidence of a wide debris disc — a solar system caught in the middle of forming.",
  },
  Dubhe: {
    bayer: "Alpha Ursae Majoris",
    cls: "K",
    kelvin: 4660,
    mag: 1.79,
    ly: 123,
    radius: 30,
    type: "Orange giant",
    desc: "The outer pointer: draw a line from Dubhe through Merak and extend it five times to land on Polaris. It is the only orange giant in the Dipper, already swollen off the main sequence.",
  },

  // ── Cassiopeia ───────────────────────────────────────────────────────────
  Segin: {
    bayer: "Epsilon Cassiopeiae",
    cls: "B",
    kelvin: 15174,
    mag: 3.37,
    ly: 410,
    radius: 6,
    type: "Blue giant",
    desc: "The last stroke of the W. A young, fast-rotating giant about 2,500 times the Sun's luminosity, it is likely a shell star surrounded by cast-off gas.",
  },
  Ruchbah: {
    bayer: "Delta Cassiopeiae",
    cls: "A",
    kelvin: 8600,
    mag: 2.68,
    ly: 99.4,
    radius: 3.9,
    type: "Eclipsing binary",
    desc: "Cassiopeia's 'knee'. A companion passes in front of it every 759 days, dipping its brightness slightly — a rhythm patient observers can still track by eye.",
  },
  "Gamma Cas": {
    bayer: "Gamma Cassiopeiae",
    cls: "B",
    kelvin: 25000,
    mag: 2.47,
    ly: 550,
    radius: 10,
    type: "Variable shell star",
    desc: "The centre of the W and the prototype of an entire class of erratic X-ray stars. It spins near its break-up speed, flinging a disc of gas off its equator that brightens and fades unpredictably.",
  },
  Schedar: {
    bayer: "Alpha Cassiopeiae",
    cls: "K",
    kelvin: 4530,
    mag: 2.24,
    ly: 228,
    radius: 42,
    type: "Orange giant",
    desc: "The queen's 'breast' and the constellation's brightest star. Forty-two times the Sun's radius, it has exhausted its core hydrogen and now burns as a cooling orange giant.",
  },
  Caph: {
    bayer: "Beta Cassiopeiae",
    cls: "F",
    kelvin: 7080,
    mag: 2.28,
    ly: 54.7,
    radius: 3.5,
    type: "Yellow-white giant",
    desc: "One end of the W and a Delta Scuti pulsator — it swells and shrinks every 2.5 hours. Caph sits almost on the prime meridian of the sky, a natural clock hand for astronomers.",
  },

  // ── Lyra ─────────────────────────────────────────────────────────────────
  Vega: {
    bayer: "Alpha Lyrae",
    cls: "A",
    kelvin: 9602,
    mag: 0.03,
    ly: 25,
    radius: 2.36,
    type: "White main-sequence",
    desc: "The first star ever photographed and the original zero point of the magnitude scale. It rotates so quickly it is visibly flattened, and it will take its turn as Earth's pole star again around the year 13,700.",
  },
  "Epsilon Lyrae": {
    bayer: "Epsilon Lyrae",
    cls: "A",
    kelvin: 8000,
    mag: 4.59,
    ly: 162,
    radius: 2.6,
    type: "Double double",
    desc: "The famous 'Double Double': binoculars split it into two stars, and a telescope splits each of those into two again. Four stars bound in one slow gravitational dance.",
  },
  "Zeta Lyrae": {
    bayer: "Zeta Lyrae",
    cls: "A",
    kelvin: 7900,
    mag: 4.36,
    ly: 156,
    radius: 2.3,
    type: "Wide binary",
    desc: "A comfortable pair for small telescopes, forming the top corner of the harp's frame. The brighter component is a chemically peculiar star with unusual metal abundances in its atmosphere.",
  },
  Sheliak: {
    bayer: "Beta Lyrae",
    cls: "B",
    kelvin: 13300,
    mag: 3.52,
    ly: 960,
    radius: 15,
    type: "Eclipsing contact binary",
    desc: "Two stars so close they are pulled into teardrops and are actively trading matter through a hot accretion stream. Its brightness swings on a 12.9-day cycle you can follow without instruments.",
  },
  Sulafat: {
    bayer: "Gamma Lyrae",
    cls: "B",
    kelvin: 10000,
    mag: 3.26,
    ly: 620,
    radius: 15,
    type: "Blue-white giant",
    desc: "The brightest corner of the harp after Vega. Sulafat means 'the tortoise' — a nod to the shell that legend says formed the body of the first lyre.",
  },

  // ── Cygnus ───────────────────────────────────────────────────────────────
  Deneb: {
    bayer: "Alpha Cygni",
    cls: "A",
    kelvin: 8525,
    mag: 1.25,
    ly: 2615,
    radius: 203,
    type: "White supergiant",
    desc: "The swan's tail and a corner of the Summer Triangle. One of the most luminous stars known at roughly 196,000 Suns — it looks ordinary only because it is over 2,600 light-years away.",
  },
  Sadr: {
    bayer: "Gamma Cygni",
    cls: "F",
    kelvin: 6100,
    mag: 2.23,
    ly: 1800,
    radius: 150,
    type: "Yellow supergiant",
    desc: "The heart of the Northern Cross, embedded in a vast field of glowing hydrogen known as the Gamma Cygni Nebula. Its name literally means 'the chest'.",
  },
  "Eta Cygni": {
    bayer: "Eta Cygni",
    cls: "K",
    kelvin: 4700,
    mag: 3.89,
    ly: 139,
    radius: 11,
    type: "Orange giant",
    desc: "A quiet waypoint along the swan's neck. It lies almost in line with Cygnus X-1, the first black hole ever identified — invisible, but only a short hop across this patch of sky.",
  },
  Albireo: {
    bayer: "Beta Cygni",
    cls: "K",
    kelvin: 4270,
    mag: 3.05,
    ly: 430,
    radius: 69,
    type: "Golden giant with blue companion",
    desc: "Widely called the most beautiful double star in the sky: a deep gold giant paired with a vivid blue-white companion. The colour contrast is obvious in even a modest telescope.",
  },
  Fawaris: {
    bayer: "Delta Cygni",
    cls: "B",
    kelvin: 10150,
    mag: 2.87,
    ly: 165,
    radius: 5.1,
    type: "Blue-white triple",
    desc: "The leading wingtip of the swan. Around the year 11,250 the slow wobble of Earth's axis will make Fawaris the north pole star.",
  },
  Gienah: {
    bayer: "Epsilon Cygni",
    cls: "K",
    kelvin: 4710,
    mag: 2.48,
    ly: 72.7,
    radius: 10.8,
    type: "Orange giant",
    desc: "The trailing wingtip, and one of the closest bright giants to us. Its name means 'the wing' — the same root used for a star in Corvus, the crow.",
  },

  // ── Scorpius ─────────────────────────────────────────────────────────────
  Dschubba: {
    bayer: "Delta Scorpii",
    cls: "B",
    kelvin: 27400,
    mag: 2.32,
    ly: 490,
    radius: 6.7,
    type: "Blue subgiant",
    desc: "The scorpion's forehead. In 2000 it unexpectedly brightened by more than half a magnitude as it threw off a disc of gas, and it has stayed variable ever since.",
  },
  Acrab: {
    bayer: "Beta Scorpii",
    cls: "B",
    kelvin: 28000,
    mag: 2.56,
    ly: 400,
    radius: 6.3,
    type: "Multiple system",
    desc: "At least six stars bound together in the scorpion's claw. The Moon regularly passes in front of it, and those occultations are how astronomers first untangled the system.",
  },
  Antares: {
    bayer: "Alpha Scorpii",
    cls: "M",
    kelvin: 3660,
    mag: 1.06,
    ly: 550,
    radius: 680,
    type: "Red supergiant",
    desc: "The scorpion's heart. Its name means 'rival of Mars' for its identical fiery colour. Roughly 680 times the Sun's radius, it is close enough to the end of its life to explode as a supernova on astronomical short notice.",
  },
  "Tau Scorpii": {
    bayer: "Tau Scorpii",
    cls: "B",
    kelvin: 31440,
    mag: 2.82,
    ly: 470,
    radius: 6.5,
    type: "Blue main-sequence",
    desc: "A remarkably slow-spinning hot star, which makes it a reference standard for studying stellar atmospheres. Its surface hosts an unusually complex magnetic field.",
  },
  Sargas: {
    bayer: "Theta Scorpii",
    cls: "F",
    kelvin: 7268,
    mag: 1.86,
    ly: 300,
    radius: 26,
    type: "Yellow-white giant",
    desc: "A bright bend in the scorpion's tail, carrying one of the oldest surviving star names — it comes down to us from ancient Sumerian.",
  },
  Shaula: {
    bayer: "Lambda Scorpii",
    cls: "B",
    kelvin: 25000,
    mag: 1.62,
    ly: 570,
    radius: 6.4,
    type: "Blue subgiant triple",
    desc: "The stinger, and the 25th brightest star in the sky. Its name means 'the raised tail'. Three stars orbit here, including a rare pre-main-sequence companion still contracting.",
  },
  Lesath: {
    bayer: "Upsilon Scorpii",
    cls: "B",
    kelvin: 22000,
    mag: 2.7,
    ly: 580,
    radius: 6,
    type: "Blue subgiant",
    desc: "Shaula's near-twin, forming the pair of stars long called the 'cat's eyes'. Together they mark the venom of the tail — a coincidence of alignment, not a true binary.",
  },

  // ── Draco ────────────────────────────────────────────────────────────────
  Giausar: {
    bayer: "Lambda Draconis",
    cls: "M",
    kelvin: 3958,
    mag: 3.84,
    ly: 333,
    radius: 71,
    type: "Red giant",
    desc: "The dragon's tail tip. A cool, bloated giant whose name derives from an Arabic term for the celestial dragon itself.",
  },
  Thuban: {
    bayer: "Alpha Draconis",
    cls: "A",
    kelvin: 9800,
    mag: 3.65,
    ly: 303,
    radius: 4.4,
    type: "White giant binary",
    desc: "Earth's pole star around 2700 BC — the Great Pyramid's descending passage was aimed straight at it. Precession has since carried the pole away to Polaris.",
  },
  Edasich: {
    bayer: "Iota Draconis",
    cls: "K",
    kelvin: 4545,
    mag: 3.29,
    ly: 101,
    radius: 11.9,
    type: "Orange giant",
    desc: "The first giant star ever confirmed to host a planet: a world several times Jupiter's mass on a steeply elliptical orbit, discovered in 2002.",
  },
  Aldhibah: {
    bayer: "Zeta Draconis",
    cls: "B",
    kelvin: 13400,
    mag: 3.17,
    ly: 330,
    radius: 3.6,
    type: "Blue-white giant",
    desc: "A coil in the dragon's body, named 'the hyenas'. It lies close to the north ecliptic pole, so it never strays far from the top of the sky.",
  },
  Grumium: {
    bayer: "Xi Draconis",
    cls: "K",
    kelvin: 4445,
    mag: 3.75,
    ly: 112,
    radius: 12,
    type: "Orange giant",
    desc: "The dragon's lower jaw. A steady, unremarkable giant — which is precisely why it is used as a comparison star for measuring more temperamental neighbours.",
  },
  Eltanin: {
    bayer: "Gamma Draconis",
    cls: "K",
    kelvin: 3930,
    mag: 2.23,
    ly: 154,
    radius: 48.15,
    type: "Orange giant",
    desc: "Draco's brightest star and the 'zenith star' of London — its passage overhead led James Bradley to discover the aberration of starlight in 1728, the first hard proof Earth moves.",
  },
  Rastaban: {
    bayer: "Beta Draconis",
    cls: "G",
    kelvin: 5160,
    mag: 2.79,
    ly: 380,
    radius: 40,
    type: "Yellow supergiant",
    desc: "The dragon's head, paired with Eltanin as its two eyes. A yellow supergiant roughly 950 times the Sun's luminosity, with a faint dwarf companion in tow.",
  },

  // ── Cepheus ──────────────────────────────────────────────────────────────
  Alderamin: { bayer: "Alpha Cephei", cls: "A", kelvin: 7700, mag: 2.45, ly: 49, radius: 2.4, type: "White subgiant", desc: "The king's shoulder, spinning once every 12 hours — so fast it is squashed into a visible ellipse. Precession will make it the north pole star around the year 7500." },
  Alfirk: { bayer: "Beta Cephei", cls: "B", kelvin: 27000, mag: 3.23, ly: 690, radius: 5.6, type: "Pulsating blue giant", desc: "The prototype of the Beta Cephei variables: it swells and shrinks every 4.6 hours, driven by iron opacity deep in its envelope." },
  Errai: { bayer: "Gamma Cephei", cls: "K", kelvin: 4800, mag: 3.21, ly: 45, radius: 4.9, type: "Orange subgiant", desc: "Host to one of the first exoplanets ever suspected — a gas giant confirmed in 2003. It becomes Earth's pole star around the year 4000." },
  "Zeta Cephei": { bayer: "Zeta Cephei", cls: "K", kelvin: 4600, mag: 3.35, ly: 730, radius: 51, type: "Orange bright giant", desc: "A cooling bright giant marking the base of the king's crown, roughly 1,000 times more luminous than the Sun." },
  "Iota Cephei": { bayer: "Iota Cephei", cls: "K", kelvin: 4800, mag: 3.52, ly: 115, radius: 11.7, type: "Orange giant", desc: "A steady giant closing the Cepheus box, often used as a comparison star for the constellation's famously erratic variables." },

  // ── Aquila ───────────────────────────────────────────────────────────────
  Altair: { bayer: "Alpha Aquilae", cls: "A", kelvin: 7550, mag: 0.76, ly: 16.7, radius: 1.8, type: "White main-sequence", desc: "One of the closest bright stars and a corner of the Summer Triangle. It rotates in under nine hours, flattening it so severely that its equator is 22% wider than its poles — the first star ever imaged as a disc besides the Sun." },
  Tarazed: { bayer: "Gamma Aquilae", cls: "K", kelvin: 4100, mag: 2.72, ly: 395, radius: 95, type: "Orange bright giant", desc: "The eagle's shoulder, a bloated giant 2,900 times the Sun's luminosity that has already burned through its core hydrogen." },
  Alshain: { bayer: "Beta Aquilae", cls: "G", kelvin: 5100, mag: 3.71, ly: 44.7, radius: 3.1, type: "Yellow subgiant", desc: "A near neighbour just leaving the main sequence — a preview of what the Sun will look like in a few billion years." },
  "Deneb el Okab": { bayer: "Zeta Aquilae", cls: "A", kelvin: 9620, mag: 2.99, ly: 83, radius: 2.4, type: "White main-sequence", desc: "The eagle's tail. A rapid rotator with a faint red-dwarf companion trailing far behind it." },
  "Epsilon Aquilae": { bayer: "Epsilon Aquilae", cls: "K", kelvin: 4780, mag: 4.02, ly: 154, radius: 10, type: "Orange giant", desc: "A quiet giant on the eagle's trailing wing, known in Arabic tradition as one of the 'kite' stars." },

  // ── Taurus ───────────────────────────────────────────────────────────────
  Aldebaran: { bayer: "Alpha Tauri", cls: "K", kelvin: 3900, mag: 0.85, ly: 65.3, radius: 45, type: "Orange giant", desc: "The bull's eye, and the fourteenth brightest star in the sky. Pioneer 10 is drifting toward it and will arrive in about two million years." },
  Elnath: { bayer: "Beta Tauri", cls: "B", kelvin: 13800, mag: 1.65, ly: 134, radius: 4.2, type: "Blue-white giant", desc: "The tip of the bull's northern horn, shared historically with the chariot of Auriga next door. Its magnetic field organises silicon patches on its surface." },
  Alcyone: { bayer: "Eta Tauri", cls: "B", kelvin: 12300, mag: 2.87, ly: 440, radius: 10, type: "Blue giant (Pleiades)", desc: "The brightest star of the Pleiades cluster — a multiple system wrapped in a disc of gas, and the anchor of the most famous star cluster in the sky." },
  Ain: { bayer: "Epsilon Tauri", cls: "K", kelvin: 4900, mag: 3.53, ly: 155, radius: 12.7, type: "Orange giant", desc: "The 'second eye' of the bull and a member of the Hyades cluster. It hosts a confirmed planet several times Jupiter's mass." },
  Tianguan: { bayer: "Zeta Tauri", cls: "B", kelvin: 22000, mag: 3.0, ly: 440, radius: 5.5, type: "Blue giant binary", desc: "The southern horn tip, sitting right beside the Crab Nebula — the wreckage of the supernova Chinese astronomers recorded in 1054." },

  // ── Canis Major ──────────────────────────────────────────────────────────
  Sirius: { bayer: "Alpha Canis Majoris", cls: "A", kelvin: 9940, mag: -1.46, ly: 8.6, radius: 1.71, type: "Brightest star (binary)", desc: "The brightest star in the night sky, and one of the nearest. Its dense white-dwarf companion, Sirius B, packs the Sun's mass into an Earth-sized sphere." },
  Mirzam: { bayer: "Beta Canis Majoris", cls: "B", kelvin: 25000, mag: 1.98, ly: 490, radius: 9.7, type: "Pulsating blue giant", desc: "The 'herald' that rises just before Sirius. A Beta Cephei variable whose brightness shivers every six hours." },
  Adhara: { bayer: "Epsilon Canis Majoris", cls: "B", kelvin: 22900, mag: 1.5, ly: 430, radius: 13.9, type: "Blue supergiant", desc: "The strongest source of extreme ultraviolet light in the sky. Around five million years ago it passed within 34 light-years of us and outshone everything else in the heavens." },
  Wezen: { bayer: "Delta Canis Majoris", cls: "F", kelvin: 6390, mag: 1.83, ly: 1600, radius: 215, type: "Yellow-white supergiant", desc: "Only about ten million years old but already dying: it has stopped fusing hydrogen and is swelling toward a red supergiant end." },
  Aludra: { bayer: "Eta Canis Majoris", cls: "B", kelvin: 15500, mag: 2.45, ly: 2000, radius: 80, type: "Blue supergiant", desc: "The dog's tail, roughly 176,000 times the Sun's luminosity, shedding mass in a strong wind on its way to a supernova." },

  // ── Sagittarius ──────────────────────────────────────────────────────────
  "Kaus Australis": { bayer: "Epsilon Sagittarii", cls: "B", kelvin: 9960, mag: 1.85, ly: 143, radius: 6.8, type: "Blue-white giant", desc: "The brightest star of Sagittarius and the bottom of the archer's bow. It sits near the direction of the galactic centre, in the richest star fields we can see." },
  "Kaus Media": { bayer: "Delta Sagittarii", cls: "K", kelvin: 4200, mag: 2.7, ly: 348, radius: 16, type: "Orange giant", desc: "The middle of the bow. Its light passes through the thick dust of the inner galaxy, reddening it further than its temperature alone would." },
  "Kaus Borealis": { bayer: "Lambda Sagittarii", cls: "K", kelvin: 4770, mag: 2.82, ly: 78, radius: 11, type: "Orange giant", desc: "The top of the bow, and the lid of the famous 'Teapot' asterism. The Lagoon Nebula lies just off its spout." },
  Nunki: { bayer: "Sigma Sagittarii", cls: "B", kelvin: 18890, mag: 2.05, ly: 228, radius: 4.5, type: "Blue main-sequence", desc: "Carrying a Babylonian name older than the Greek constellations. It lies near the ecliptic, so the Moon and planets regularly graze past it." },
  Ascella: { bayer: "Zeta Sagittarii", cls: "A", kelvin: 9700, mag: 2.6, ly: 88, radius: 6, type: "White giant binary", desc: "Two nearly identical white stars orbiting each other every 21 years — the archer's armpit, and the base of the Teapot." },
  Alnasl: { bayer: "Gamma Sagittarii", cls: "K", kelvin: 4850, mag: 2.98, ly: 96, radius: 12, type: "Orange giant", desc: "The arrowhead. A line drawn from here points almost exactly at Sagittarius A*, the supermassive black hole at the centre of the Milky Way." },

  // ── Leo ──────────────────────────────────────────────────────────────────
  Regulus: { bayer: "Alpha Leonis", cls: "B", kelvin: 12460, mag: 1.4, ly: 79.3, radius: 3.1, type: "Blue-white main-sequence", desc: "The 'little king' and the heart of the lion. It spins at 320 km/s — a third of the speed that would tear it apart — leaving it dramatically egg-shaped." },
  Denebola: { bayer: "Beta Leonis", cls: "A", kelvin: 8500, mag: 2.14, ly: 35.9, radius: 1.73, type: "White main-sequence", desc: "The lion's tail. A young Delta Scuti pulsator surrounded by a substantial debris disc, meaning planets may still be assembling around it." },
  Algieba: { bayer: "Gamma Leonis", cls: "K", kelvin: 4470, mag: 2.08, ly: 130, radius: 31.9, type: "Golden giant double", desc: "A gorgeous gold-and-yellow pair for small telescopes, marking the lion's mane. The brighter component hosts a confirmed giant planet." },
  Zosma: { bayer: "Delta Leonis", cls: "A", kelvin: 8300, mag: 2.56, ly: 58.4, radius: 2.1, type: "White main-sequence", desc: "The lion's hip. It rotates fast enough to be noticeably oblate and is nearing the end of its hydrogen-burning life." },
  Chertan: { bayer: "Theta Leonis", cls: "A", kelvin: 9350, mag: 3.33, ly: 165, radius: 4.0, type: "White subgiant", desc: "The lion's rear haunch. An unusually metal-rich star with an infrared excess that hints at surrounding dust." },
  Adhafera: { bayer: "Zeta Leonis", cls: "F", kelvin: 7030, mag: 3.44, ly: 274, radius: 6.5, type: "Yellow-white giant", desc: "Part of the sickle that forms the lion's head. Its name means 'the curl' — a lock of the mane." },

  // ── Boötes ───────────────────────────────────────────────────────────────
  Arcturus: { bayer: "Alpha Bootis", cls: "K", kelvin: 4286, mag: -0.05, ly: 36.7, radius: 25.4, type: "Orange giant", desc: "The brightest star in the northern celestial hemisphere. It belongs to an older population of stars racing through the galaxy at an angle to the disc — a visitor from the halo." },
  Izar: { bayer: "Epsilon Bootis", cls: "K", kelvin: 4550, mag: 2.37, ly: 210, radius: 33, type: "Orange giant double", desc: "Nicknamed 'Pulcherrima', the most beautiful: an orange giant with a blue-white companion, one of the finest colour-contrast doubles in the sky." },
  Muphrid: { bayer: "Eta Bootis", cls: "G", kelvin: 6100, mag: 2.68, ly: 37, radius: 2.7, type: "Yellow subgiant", desc: "A close neighbour of Arcturus on the sky and in space — only about 3 light-years separate them. From Arcturus, Muphrid would blaze brighter than Venus." },
  Seginus: { bayer: "Gamma Bootis", cls: "A", kelvin: 7800, mag: 3.03, ly: 85, radius: 3.4, type: "White giant variable", desc: "A Delta Scuti pulsator at the herdsman's shoulder, changing brightness slightly every seven hours." },
  Nekkar: { bayer: "Beta Bootis", cls: "G", kelvin: 4930, mag: 3.49, ly: 225, radius: 21.5, type: "Yellow giant", desc: "The herdsman's head. Normally placid, it has been caught throwing off enormous X-ray flares far stronger than anything the Sun produces." },

  // ── Crux ─────────────────────────────────────────────────────────────────
  Acrux: { bayer: "Alpha Crucis", cls: "B", kelvin: 28000, mag: 0.77, ly: 321, radius: 7.8, type: "Blue multiple", desc: "The foot of the Southern Cross and the thirteenth brightest star in the sky. Three hot blue stars share the system, all destined to end as supernovae." },
  Mimosa: { bayer: "Beta Crucis", cls: "B", kelvin: 27000, mag: 1.25, ly: 280, radius: 8.4, type: "Pulsating blue giant", desc: "The eastern arm of the Cross, and one of the hottest bright stars visible to the naked eye. It pulses on a cycle of a few hours." },
  Gacrux: { bayer: "Gamma Crucis", cls: "M", kelvin: 3689, mag: 1.63, ly: 88.6, radius: 84, type: "Red giant", desc: "The nearest red giant to Earth, and the top of the Cross. Its atmosphere is enriched with barium dredged up from its own interior." },
  Imai: { bayer: "Delta Crucis", cls: "B", kelvin: 22570, mag: 2.79, ly: 345, radius: 8, type: "Blue subgiant", desc: "The western arm of the Cross, completing the pattern that has guided southern navigators for centuries." },

  // ── Centaurus ────────────────────────────────────────────────────────────
  "Rigil Kentaurus": { bayer: "Alpha Centauri", cls: "G", kelvin: 5790, mag: -0.27, ly: 4.4, radius: 1.22, type: "Nearest star system", desc: "The closest stellar system to the Sun: two sunlike stars plus the red dwarf Proxima, which hosts a planet in its habitable zone. Light from here left just over four years ago." },
  Hadar: { bayer: "Beta Centauri", cls: "B", kelvin: 25000, mag: 0.61, ly: 390, radius: 9, type: "Blue giant triple", desc: "The other 'pointer' to the Southern Cross. Three massive blue stars, each pulsating, together radiating over 40,000 Suns of light." },
  Menkent: { bayer: "Theta Centauri", cls: "K", kelvin: 4980, mag: 2.06, ly: 61, radius: 10.6, type: "Orange giant", desc: "The centaur's shoulder, and one of the closest bright giants — a star caught in the brief, luminous act of dying." },
  Muhlifain: { bayer: "Gamma Centauri", cls: "A", kelvin: 9100, mag: 2.2, ly: 130, radius: 4, type: "White giant binary", desc: "Two nearly identical white stars circling each other every 84 years, marking the centaur's flank." },

  // ── Carina ───────────────────────────────────────────────────────────────
  Canopus: { bayer: "Alpha Carinae", cls: "F", kelvin: 7400, mag: -0.74, ly: 310, radius: 71, type: "Yellow-white supergiant", desc: "The second brightest star in the night sky and the favourite attitude reference for interplanetary spacecraft — bright, isolated, and unmistakable." },
  Miaplacidus: { bayer: "Beta Carinae", cls: "A", kelvin: 9030, mag: 1.68, ly: 113, radius: 6.8, type: "White giant", desc: "The 'placid waters' at the keel of the ship Argo. A fast rotator seen nearly pole-on from Earth." },
  Avior: { bayer: "Epsilon Carinae", cls: "K", kelvin: 4300, mag: 1.86, ly: 610, radius: 153, type: "Orange giant binary", desc: "An orange giant paired with a hot blue companion — one of the few bright stars whose name was invented in the 20th century, for aviation navigation charts." },
  Aspidiske: { bayer: "Iota Carinae", cls: "A", kelvin: 7500, mag: 2.21, ly: 690, radius: 43, type: "White supergiant", desc: "A supergiant on the ship's keel, roughly 4,900 times the Sun's luminosity and visibly losing mass into space." },
};

export function starInfo(name: string): StarInfo | null {
  return STAR_ATLAS[name] ?? null;
}

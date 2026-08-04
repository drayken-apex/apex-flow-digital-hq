# THE APEX DESIGN LANGUAGE

**Codename: INSTRUMENT**
Version 1.0 — canonical. Every page, component, animation, and interaction built for Apex Flow Solutions after this document must be derivable from it. If a design decision cannot be traced to a principle here, it is not Apex.

---

## 0. THE ONE IDEA

Apex does not sell a website. Apex sells **an operating system for an organization**.
Therefore the interface must not behave like a brochure that describes a system. It must behave like **the instrument panel of that system, running live, with the user's own operation on the dial.**

Every screen answers one question: *what is happening, and what do I do about it?*

**The recognition test:** remove the logo. A stranger must still identify Apex from a single screenshot, because of four signature marks that appear nowhere else together:

1. **The engraved index** — every element of consequence carries a machined ordinal (`01`, `02`, `03`) in monospace, small-caps-wide, at 62% luminance. Content is *catalogued*, never merely listed.
2. **The hairline rule that extends on approach** — a 1px seam under each title that grows from 24px to full width as attention arrives. Nothing on the page is underlined; things are *ruled*.
3. **The instrument well** — glyphs never float. Each sits inside a recessed, inner-shadowed well with a single lit rim, like a gauge set into a fascia.
4. **The lit spine** — vertical processes (timelines, ledgers, flows) are a single continuous illuminated filament with nodes, never a zig-zag of alternating cards.

Anything that reads as "cards on a page" has failed the test and must be rebuilt.

---

## 1. SPACING PHILOSOPHY — *Pressure, not padding*

Space is not emptiness. Space is **pressure**: it tells the eye what is load-bearing.

- **The 4/8 chassis.** All spacing resolves to multiples of 4px; structural spacing to 8px. Nothing is 15px, 25px, or 30px. Ever.
- **The rhythm ladder.** Only these gaps exist: `4, 8, 12, 16, 24, 32, 48, 72, 112, 168`. Adjacent steps are near-imperceptible; skipped steps are decisive. Never use two adjacent steps to signal a hierarchy change — skip one.
- **Asymmetric interior.** Plates breathe more at the bottom than the top (top 32 / bottom 40 at desktop). This reads as *weight settling*, which reads as *build quality*.
- **Compression = importance.** Dense, tight typesetting signals instrumentation and authority. Loose, airy typesetting signals marketing. Apex is dense at the readout and generous at the seam.
- **Section pressure.** Vertical section rhythm is `112` mobile / `168` desktop, but sections never *end* — see §9. Space between sections is atmosphere, not a gutter.
- **Optical alignment beats mathematical alignment.** Numerals, quotes, and glyphs get negative optical offsets so edges look flush, not measure flush.

---

## 2. TYPOGRAPHY PHILOSOPHY — *Three voices, never four*

Apex speaks in exactly three registers. A fourth is a defect.

| Voice | Role | Treatment |
|---|---|---|
| **Display** | Statements of consequence. Headlines only. | Tight tracking (`-0.02em` to `-0.035em`), weight 600, line-height 1.05–1.2. Never all-caps. Never a gradient across a full sentence. |
| **Prose** | Explanation. Everything the reader must understand. | 15–17px, line-height **1.75** (non-negotiable), measure capped at **68ch**. |
| **Engraved** | Instrumentation: labels, indices, units, states, metadata. | Monospace, 10–11px, uppercase, tracking `0.18em`, luminance 62%. |

Rules:
- **Numerals are architecture.** Metrics render at display scale with tabular figures and optical tightening. A number is the largest thing in its neighbourhood — never a decorative icon.
- **No text shadows. No outlines. No stroked type.** Legibility comes from the veil (§4), not from typographic hacks.
- **The word-reveal is the only headline animation.** Words rise 8px and clear their blur on a single 620ms curve, staggered 40ms. No character-by-character typing, no scramble, no letter spin.
- **One headline per view holds the eye.** If two compete, one becomes Prose.

---

## 3. COLOR PHILOSOPHY — *Graphite, platinum, and one live signal*

Apex is a dark instrument in a dim room. Color is **information budget**, and the budget is small.

- **The field:** near-black graphite, `oklch(0.08 0.006 252)`. Slightly blue-cool, never neutral grey, never warm.
- **The material:** platinum and silver — `0.96 / 0.84 / 0.62` luminance steps. Metal is expressed through *luminance separation*, not saturation.
- **The signal:** exactly one chromatic accent, `oklch(0.62 0.215 252)`. It means **live, active, or actionable — nothing else.** It never decorates. If accent appears on something inert, that is a bug.
- **Accent scarcity law:** accent covers **under 3% of any viewport**. A second hue is forbidden; state (success/warn/error) is expressed by luminance and rim intensity, not a new palette.
- **No gradient may span more than 18% luminance** — beyond that it stops reading as light on metal and starts reading as a poster.
- **All color is a semantic token in `src/styles.css`, in `oklch`.** Hardcoded utilities (`text-white`, `bg-[#...]`) are prohibited in components. Perceptual space only, so that every tint mixes like real light.

---

## 4. LIGHTING PHILOSOPHY — *One sun, one lens*

The scene has a single, consistent light model. Break it and everything looks synthetic.

1. **Key light from above, slightly left.** Every top rim is lit; every bottom edge is shadowed. Never invert this per component.
2. **Rim before fill.** Surfaces are defined by a 1px lit top edge (`white / 0.10`) rather than by a border on all four sides. Full four-side borders are a fallback, not a style.
3. **The specular sheen** tracks the pointer across plates as a soft elliptical highlight — this is *the material catching the light*, so it must move with physical lag, never snap.
4. **Bloom is emitted, not painted.** Glow only originates from things that are actually live (accent, active state, the spine). Decorative blur behind inert content is banned.
5. **The legibility veil.** Any bright environmental field (nebula, aurora, galactic core) sits under a fixed contrast veil so type always clears 7:1 against it. Atmosphere never wins against reading.
6. **Grain over gloss.** A whisper of film grain unifies layers and kills banding. Glassmorphism-as-a-look is forbidden; translucency is only used where something is genuinely *in front of* something else.

---

## 5. DEPTH PHILOSOPHY — *Four planes, absolute*

Depth is a fixed stage, not an arbitrary z-index scramble.

| Plane | Contents | Behaviour |
|---|---|---|
| **I — Cosmos** | Starfield, sectors, galaxy | Parallax 0.15×, never interactive |
| **II — Atmosphere** | Aurora, shafts, grain, veil, cursor lens | Pointer-events none, always |
| **III — Instrument** | All content, plates, wells, spines | Parallax 1×, fully interactive |
| **IV — Command** | Header, HUD, progress filament, overlays | Fixed, above everything, minimal |

Rules: content never enters Plane I or II. Nothing on Plane II may ever intercept a click — **every button must be independently clickable at all times.** Shadow depth encodes elevation on a single ramp; a component may not invent a shadow.

---

## 6. MOTION PHILOSOPHY — *Physics, and one curve*

Motion in Apex is **explanation**, not entertainment.

- **The Apex curve:** `cubic-bezier(0.16, 0.84, 0.44, 1)`. One easing across the entire product. Fast departure, long settle — the feel of a machined part seating into its housing.
- **Durations:** state 180ms · surface 320ms · reveal 620ms · environment 8–40s. Nothing between 700ms and 8s; that band feels sluggish.
- **Transform and opacity only.** Never animate layout, width, height, or top/left. 60fps is a requirement, not a target.
- **Reveal is a rise, not a fade.** Content arrives with 12px translate + blur clear, staggered 60ms by index. Never scale-in, never slide from the side, never bounce.
- **Motion must teach.** A flow animates in its true order of operations. A metric counts up because the number is accruing. If an animation does not carry a fact, delete it.
- **Environmental drift is continuous and never loops visibly.** The page is alive when idle — but at an amplitude the user notices only if they look for it.
- **`prefers-reduced-motion` removes all environment and reveal motion and keeps every state transition.** Accessibility is not a downgraded skin.

---

## 7. INTERACTION PHILOSOPHY — *The surface answers*

Every interactive surface responds in **three graduated stages**, always in this order:

1. **Approach** (pointer nearby) — the rule extends, the well warms, the plate leans up to 6px toward the cursor. The interface acknowledges attention *before* contact.
2. **Contact** (hover/focus) — rim brightens, sheen locks to the pointer, the action label and its `↗` resolve from 0 to full.
3. **Commit** (press) — 1px depression on the light axis and a rim flash. Physical confirmation.

Laws:
- **Focus-visible is designed, not inherited** — a 2px accent rim plus outer halo, identical in quality to hover. Keyboard is a first-class input.
- **Hit targets ≥ 44px.** Magnet motion never moves a target out from under a finger; on touch, magnetism is off and Approach collapses into Contact.
- **No hover-only truth.** Anything essential revealed on hover must also be reachable by focus and present on touch.
- **No spinners.** Waiting is shown as an instrument settling: skeleton plates with a traversing sheen at the real final geometry.
- **Never a modal for something a plane can carry.** Overlays are Plane IV and rare.

---

## 8. NAVIGATION PHILOSOPHY — *Position, not menus*

Navigation tells the user **where they are in the system**, not merely where they may go.

- The header is a **rail**, not a menu bar: hairline seam, engraved section indices, current position lit with accent.
- A **scroll filament** at the very top reports depth through the current document — instrumentation, not chrome.
- Long documents carry a **sector rail** listing the ordered regions, current one lit. The user always knows the chapter.
- **Navigation is role-aware by default.** The same URL is a different instrument for owner, worker, and customer. Nobody is ever shown a control they cannot operate — the surface is filtered, not disabled.
- **Distinct content gets a distinct route.** Hash anchors are for scrolling within one document only.

---

## 9. STORYTELLING PHILOSOPHY — *One continuous descent*

A page is not a stack of sections. It is **a single continuous descent through one argument**.

The canonical arc, in order: **Tension → Reframe → Mechanism → Proof → Consequence → Invitation.**

- **Section boundaries must dissolve.** No full-width horizontal divider, ever. Transitions happen through atmospheric change: the sky shifts sector, the light angle rotates, density tightens.
- **Every scroll must pay.** If a viewport of scrolling reveals no new fact, mechanism, or number, that viewport is deleted.
- **Show the mechanism, then name it.** Apex demonstrates before it claims. Never a claim followed by an illustration of the claim.
- **Copy is engineering, not marketing.** Declarative, specific, quantified. No "unlock," "supercharge," "revolutionize," "seamless," or "cutting-edge." Named intervals and real numbers instead: *"Answers every call in under ten seconds."*
- **Curiosity is rewarded, not required.** Depth is layered so a skimmer gets the argument and an explorer gets the specification.

---

## 10. PRODUCT VISUALIZATION PHILOSOPHY — *Show the running system*

Apex never shows a laptop mockup, a floating browser chrome, a dashboard screenshot in a perspective frame, or stock photography of people at desks.

Instead:
- **Live, instrumented diagrams.** The ecosystem is drawn as a lit signal path with real modules; hovering a node illuminates the path *up to* it, teaching dependency order.
- **Interactive fragments over static images.** The actual control is rendered — a real toggle, a real readout, a real ledger row — at real fidelity.
- **Data is drawn, never decorated.** Charts use the single accent for the live series, luminance ramps for everything else, and no chart junk: no 3D, no drop shadows, no legends where a direct label will do.
- **When an image is unavoidable, it is procedural** — generated from real parameters (as star portraits are generated from real astronomical data), so it is unrepeatable elsewhere.

---

## 11. COMPONENT PHILOSOPHY — *A small vocabulary, ruthlessly reused*

Apex has **one radius language** (`14 / 18 / 24`), **one shadow ramp**, **one curve**, **one accent**. New visual behaviour is a system change, not a component decision.

The vocabulary (extend rarely, fork never):

- **Plate** — the house surface. Machined, indexed, ruled, sheened, magnetic. Replaces every generic card.
- **Well** — the recessed glyph housing. Replaces every floating icon.
- **Index** — the engraved ordinal. Every catalogued item carries one.
- **Rule** — the hairline that extends on approach. Replaces every underline and divider.
- **Spine / Ledger** — the lit vertical process with nodes. Replaces every timeline and stepper.
- **Readout** — oversized tabular numeral over an engraved caption, separated by faded hairlines. Replaces every stat box.
- **Rail** — the horizontal or vertical positional strip. Replaces every menu, tab bar, and pagination.
- **Dossier** — the framed editorial block for statements, quotes, and closers.
- **Signal Path** — the interactive lit diagram. Replaces every feature grid.

Governance:
- Tokens live in `src/styles.css`; components consume tokens and never literals.
- A component may not introduce a new radius, shadow, easing, or hue. If it needs one, the *language* is amended here first, then propagated everywhere.
- **shadcn primitives are re-skinned to this vocabulary, never used raw.**

---

## 12. THE PROHIBITION LIST

Never ship: purple/indigo-on-white gradients · Inter or Poppins as the display face · a three-up feature card grid with centred icons · alternating zig-zag image/text rows · glassmorphism as decoration · neon outer glow on inert elements · full-width horizontal section dividers · testimonial carousels with autoplay · bouncing scroll-down arrows · parallax without a depth model · a spinner · a hero with a laptop mockup · emoji as iconography · "trusted by" logo walls with no substance · any section recognizable as another company's.

---

## 13. ACCEPTANCE GATE

No page ships until every line is true:

1. Logo removed, still unmistakably Apex (§0 four marks present).
2. Zero hardcoded color utilities; all tokens.
3. One easing, one accent, one radius language, one shadow ramp.
4. No horizontal section divider anywhere; every seam is atmospheric.
5. Every viewport of scroll delivers a new fact.
6. Approach → Contact → Commit implemented on every interactive surface.
7. Focus-visible designed on every control; all targets ≥ 44px.
8. `prefers-reduced-motion` honoured; no environmental motion, all state motion intact.
9. Type: three voices only; prose ≤ 68ch at 1.75; contrast ≥ 7:1 over the brightest field.
10. Mobile: no label collisions, no clipped glyphs, no horizontal scroll, HUD reduced not crammed.
11. Nothing on Plane II intercepts a pointer; every button independently clickable.
12. Nothing in §12 present.

**Amendment rule:** this document is the source of truth. Changing an Apex visual behaviour means amending this file first, then propagating to tokens, then to components — in that order.

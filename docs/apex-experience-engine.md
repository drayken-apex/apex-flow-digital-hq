# THE APEX EXPERIENCE ENGINE

**Phase 2 — the experience layer above the Apex Design Language.**
Read `docs/apex-design-language.md` first; it defines *how things look and move*. This document defines *what the visitor does, learns, and feels*. Nothing here overrides the language — it is built entirely from it.

---

## 0. THE PREMISE

A visitor to Apex is not reading a site. They are **operating a system that happens to be explaining itself.**

So every screen must satisfy one contract:

> **The visitor must be able to *do* something that produces a *result* that teaches a *fact* they could not have learned by reading.**

If a block cannot pass that contract, it is copy — and copy must be small, dense, and subordinate to the instrument beside it.

---

## 1. THE ENGINE PRIMITIVES

The experience layer has a deliberately tiny vocabulary. Pages are composed from these; pages do not invent their own interactive one-offs.

### 1.1 Signal Run — *the signature Apex moment*
`SignalRun` in `src/components/site/ApexEngine.tsx`.

A single operational signal that the visitor **triggers** and then watches propagate through the real stack, in true order of operations, emitting timestamped telemetry.

Why it is Apex and not a generic animated diagram:
- It is **operated, not observed.** Nothing runs until the visitor engages it.
- **Any stage can seed the run.** Clicking stage 05 skips 01–04 and marks them *upstream — skipped*, teaching dependency direction — a fact prose cannot convey.
- It **emits telemetry**, not motion: `+0420  CRM  writes contact, org, and source`. Real dwell times, accumulating elapsed cost.
- The **readouts only have values because something ran.** No idle vanity numbers.
- Selecting a stage exposes its **mechanism**, so curiosity is rewarded with specification.

Use it once per page, as that page's central claim. Never twice.

### 1.2 Continuation — *the Learn More rule, made structural*
`Continuation` in `ApexEngine.tsx`.

A story advanced beat by beat under the visitor's own hand, whose **final beat is sealed and cannot resolve on the current page.** The link is not an invitation to browse; it is the only way to finish something the visitor already started.

Laws:
- A Continuation must be genuinely mid-thought at the seal. Sealing a completed argument is a cheat.
- Sealed text is visually redacted but **always present for screen readers**. Never hide truth from assistive tech.
- Progress is reported (`% resolved`) so the visitor can feel the unfinished remainder.
- **Every cross-page link on the site should be a Continuation or an action.** A bare "Learn more →" under a finished paragraph is a defect.

### 1.3 Readout
Telemetry as architecture: oversized tabular numeral, engraved caption, no box. Values must be *derived from live interaction or real data* — never hardcoded flourish.

Existing Design-Language primitives (Plate, Well, Index, Rule, Spine/Ledger, Rail, Dossier, Signal Path) remain the structural vocabulary. The Engine adds behaviour, not new surfaces.

---

## 2. THE CONNECTED WORLD

Every page is a **view onto one system**, not a document about a product.

- **One graph, many windows.** Each capability page runs the same stack with its own stage lit as the origin. The visitor sees the same world from a new vantage — recognition compounds into understanding.
- **Interactions carry across.** State a visitor establishes (which stage they seeded, which sector of sky they're in, whether they're signed in) persists into the next view rather than resetting.
- **Signed in, the world becomes theirs.** The Personal Lens rewrites every marketing surface into the operator's own instrument. The site and the product are the same object at two levels of authorization.
- **No page is a terminus.** Every page ends mid-sequence with an unresolved beat pointing at the next.

---

## 3. PAGE PERSONALITY MATRIX

Personality is expressed through **four dials only** — density, motion cadence, light angle, and instrument type — never through new colors or fonts. This keeps ten distinct moods inside one identity.

| Page | Emotion | Density | Cadence | Light | Instrument |
|---|---|---|---|---|---|
| **Home** | Discovery | Open → tightening | Slow reveal, long settle | High, drifting | Reactive lattice; the stack previewed |
| **Platform** | Control (mission control) | Dense, instrumented | Immediate, mechanical | Low, hard-edged rim | Full Signal Run + telemetry |
| **AI Receptionist** | Relief | Conversational, two-column | Turn-based, human timing | Warm-cool rim, breathing | Transcript that answers in real time |
| **Automation** | Excitement | Tight, technical | Cascading, self-building | Traveling highlight along paths | A run that constructs itself as it fires |
| **CRM** | Trust (memory) | Ledger-dense | Accretive, never resetting | Even, archival | Growing record — history accumulating |
| **Scheduling** | Calm | Generous, gridded | Snap-to, precise, quiet | Flat, shadowless | Grid where slots resolve on commit |
| **Analytics** | Clarity | Data-dense, one accent series | Draw-in, no bounce | Under-lit from the data | Charts that answer questions on hover |
| **Website Development** | Transformation | Split, before/after | Morph, single continuous | Sweeping key light | Live rebuild — the change happening |
| **Trust Center** | Reassurance | Plain, legible, no flourish | Almost none | Flat, honest | Verifiable facts, checkable claims |
| **About** | Human | Editorial, wide measure | Gentle, breathing | Soft, ambient | Portraits and dated record |

Test: screenshot any two pages side by side. Same identity, unmistakably different rooms. If they are interchangeable, one has no personality.

---

## 4. EMOTIONAL SEQUENCING

Each section commits to **exactly one** emotion, and sections must not repeat the previous one back to back. The canonical page arc:

**Discovery → Curiosity → Clarity → Confidence → Relief → Momentum**

Rules of feeling:
- **Relief requires prior tension.** Never offer relief before showing the cost of the status quo.
- **Confidence is earned by specificity** — a named interval, a real number, a mechanism — never by adjectives.
- **Momentum is the last beat of every page**, and it is always a Continuation.

---

## 5. MOTION AS INSTRUCTION

Every animation must answer: *what does the visitor now know that they did not before?*

- Sequence carries **order** (a run fires in dependency order — never all at once).
- Duration carries **cost** (620ms per stage because the operation takes real time).
- Direction carries **dataflow** (down and forward through the stack; upstream is dimmed, never re-lit).
- Luminance carries **state** (live, passed, skipped, idle — four readable states, no more).
- **If an animation carries no fact, it is deleted.** Ambient environment is the sole exception, and it is 8–40s, low-amplitude, and never demands attention.

---

## 6. ANTI-STATIC MANDATE

Forbidden on any page: a static hero with no reactive element · a three-up static card grid · a static SVG or PNG diagram · a screenshot standing in for a product · a static number presented as a stat · a testimonial that does nothing · an arrow chain of boxes.

Every one has a required replacement: reactive lattice · Plate with Approach/Contact/Commit · Signal Run · rendered live fragment · Readout driven by interaction · Dossier with a verifiable record · lit spine.

---

## 7. THE PRODUCT-CONTINUITY LAW

The marketing site and the Apex software are **one ecosystem**, so they share exactly one implementation of: buttons, spacing ladder, panels, typography voices, iconography, motion curve, depth planes, lighting model, data visualization, and interaction grammar.

Consequence: **a component built for the website must be usable inside the product, unmodified.** If it only works in a marketing context, it is decoration and belongs to neither.

---

## 8. THE IMPOSSIBLE TEST

Hide the logo. Hide the name. Hide all text. The screen must still be identifiably Apex through:

1. Engraved ordinals cataloguing everything of consequence.
2. Rules that extend on approach; no underlines anywhere.
3. Recessed instrument wells; no floating glyphs.
4. One lit spine per vertical process.
5. One accent, under 3% of viewport, meaning live.
6. One easing on every moving thing.
7. Four fixed depth planes with atmosphere that never intercepts a pointer.
8. Instruments that wait to be operated instead of playing at the visitor.

---

## 9. ACCEPTANCE GATE (in addition to the Design-Language gate)

1. The page contains at least one instrument the visitor operates.
2. That instrument produces a result that teaches a fact prose does not carry.
3. The page's emotion, density, cadence, light, and instrument match §3.
4. The page ends mid-sequence on a Continuation, not a summary.
5. Nothing in §6 is present.
6. Every animation on the page carries a fact (§5).
7. Reduced motion resolves instruments instantly and completely — never into a dead end.
8. All instrument state is keyboard-operable and announced (`aria-live` for telemetry); sealed copy is readable by screen readers.
9. Every interactive surface remains independently clickable; no atmosphere intercepts pointers.

**Amendment rule:** amend this file before changing an experience behaviour, then the Engine primitives, then the pages — in that order.

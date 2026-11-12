---
name: Values Vault Polish
overview: Slide-by-slide checklist for E1-S3 Vision/Mission/Values (14–35). Done items are marked [x]; remaining work focuses on slide-14 poster entry, vault lab look, and interaction polish.
todos:
  - id: slide-14
    content: "S14: Iceberg poster + green hotspot expand into overlay"
    status: completed
  - id: slides-15-21
    content: "S15–21: Spot-check Vision/Mission/Values overlays vs checklist"
    status: completed
  - id: slides-22-34
    content: "S22–34: Vault lab BG + drag/glow/wrong/correct polish"
    status: completed
  - id: slide-35
    content: "S35: Summary ticks + yellow lift arrow on complete"
    status: completed
  - id: verify-visual
    content: Browser verify each slide; mark checklist [x] when confirmed
    status: completed
isProject: false
---

# E1-S3 slides 14–35 — checklist plan

**How to read this:** `[x]` = already in build (or confirmed). `[ ]` = still to do. After implementation, mark each remaining point `[x]` only when verified visually in browser.

**Primary files:** [`js/valuesExperience.js`](js/valuesExperience.js), [`css/style.css`](css/style.css), [`js/app.js`](js/app.js), [`index.html`](index.html)

---

## Slide 14 — Iceberg poster (hotspot state)

| Point                                                                      | Status                                                                                             |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Iceberg framed poster visible (beside lift / wall context)                 | [ ]as                                                                                              |
| Poster shows Vision · Mission · Values · Iceberg · ONE TABUK TEAM          | [ ]                                                                                                |
| Green pulsing hotspot on poster/frame                                      | [ ]                                                                                                |
| No VO until learner taps poster                                            | [ ]                                                                                                |
| Tap → background dims → iceberg expands full screen → Vision reveal begins | [ ]                                                                                                |
| Yellow nav arrow bottom-left toward lift — **inactive until VMV complete** | [ ] partial: lift gated by `receptionLiftUnlocked`; not yet “after VMV only” vs early unlock paths |
| Entry path today is yellow CTA after Who We Are, not poster hotspot        | [x] current (replace/augment)                                                                      |

**Work:** Wire poster graphic (`timeline_beat_values.png` / iceberg) + green pulse hotspot → `valuesExperience.open({ start: 'vision' })`; keep yellow entry arrow as fallback.

---

## Slide 15 — Vision overlay 1 of 3

| Point | Status |
|-------|--------|
| Layout: Vision left, Mission right, both above waterline | [x] |
| Iceberg tip between them | [x] |
| Office/facility inset active below Vision | [x] |
| Manufacturing + lab slots pending | [x] |
| Mission panel visible but dimmed | [x] |
| VO: vision regional trust/quality/scale | [x] |
| PPT colors (navy/gold/waterline `#A8D8EA`) | [x] |

---

## Slide 16 — Vision overlay 2 of 3

| Point | Status |
|-------|--------|
| Office/facility ✓ dimmed | [x] |
| Manufacturing/plant active | [x] |
| Lab still pending | [x] |
| Mission still dimmed | [x] |
| Auto-advance timing from step 0→1 | [x] |

---

## Slide 17 — Vision overlay 3 of 3 (complete)

| Point | Status |
|-------|--------|
| All three support overlays shown | [x] |
| Mission activates (teal border + arrow) | [x] |
| Footer / CTA: how vision comes to life / click Mission | [x] |
| Transition into Mission hotspot phase | [x] |

---

## Slide 18 — Mission hotspot 1

| Point | Status |
|-------|--------|
| Mission panel RIGHT, above waterline, live teal | [x] |
| Full mission copy (incl. better global healthcare) | [x] |
| Hotspot 1 active: Aim for EXCELLENCE + points | [x] |
| Hotspots 2–3 visible but dimmed | [x] |
| VO: mission comes to life… | [x] |
| Vision quiet / ✓ | [x] |

---

## Slide 19 — Mission hotspot 2

| Point | Status |
|-------|--------|
| Hotspot 1 ✓ dimmed | [x] |
| Hotspot 2 active: Win through COLLABORATION | [x] |
| Hotspot 3 still dimmed | [x] |

---

## Slide 20 — Mission hotspot 3 (complete)

| Point | Status |
|-------|--------|
| Hotspot 3 active: Have a BUSINESS MINDSET | [x] |
| “Look below the surface ↓ Our Values” prompt | [x] |
| Footer: What truly drives everything we do? | [x] |
| Enter Values phase on click | [x] |

---

## Slide 21 — Values intro

| Point | Status |
|-------|--------|
| Iceberg still visible | [x] |
| Four value cards (Integrity / Respect / Stakeholder / Results) | [x] |
| Card colors/borders match deck treatment | [x] |
| VO: What guides these actions? Our values… | [x] |
| CTA into vault / see them in action | [x] |

---

## Slide 22 — Values Vault intro

| Point | Status |
|-------|--------|
| VO: Four values guide everything… unlock all four | [x] copy |
| Lab / 360 pharma corridor background (reference plate) | [ ] still lobby |
| Title THE VALUES VAULT gold | [ ] partial styling |
| “Can you unlock them all?” + 0/4 unlocked | [x] |
| 4 locked vault panels + padlock glow | [ ] glow weak / not lab float |
| Scenario card area + DRAG instruction | [x] |
| All four panels stay selectable for whole activity (no elimination) | [x] |
| Wrong = red flash+pulse; Correct = open animation + reveal | [ ] incomplete |

**Work:** Use `Scene_01_1080p.jpg` → `assets/images/vmv_vault_scene.jpg` as vault BG; restyle to match reference.

---

## Slide 23 — Scenario 1 ask (Integrity)

| Point | Status |
|-------|--------|
| VO: supplier skip quality check… | [x] |
| Floating scenario card, drag to panel | [x] |
| All 4 panels soft glow / receive | [ ] glow polish |
| Hand/grab cue on card | [ ] |
| Card snaps / drag with pointer capture | [x] |

---

## Slide 24 — Scenario 1 wrong

| Point | Status |
|-------|--------|
| Wrong VO plays | [x] |
| Wrong panel red flash + pulse **visible** | [ ] lost on instant re-render |
| Vibration short burst | [x] |
| Card snaps back to centre | [ ] |
| Panels remain locked; immediate retry | [x] |

---

## Slide 25 — Scenario 1 correct (Integrity)

| Point | Status |
|-------|--------|
| Correct VO | [x] |
| Integrity panel opens (hinge/door feel) | [ ] color only |
| Gold particle burst | [ ] |
| Reveal copy floats / shown | [x] |
| Panel stays open as progress | [x] |
| Continue → scenario 2 | [x] |

---

## Slide 26 — Scenario 2 ask (Respect)

| Point | Status |
|-------|--------|
| Integrity stays open | [x] |
| VO: colleague struggling… | [x] |
| New scenario card + same drag mechanic | [x] |
| Progress shows 1/4 | [x] |

---

## Slide 27 — Scenario 2 wrong

| Point | Status |
|-------|--------|
| Wrong VO / hint | [x] |
| Red flash + vibration + card return | [ ] same gaps as S24 |

---

## Slide 28 — Scenario 2 correct (Respect)

| Point | Status |
|-------|--------|
| Correct VO | [x] |
| Respect panel open + particle | [ ] open style only |
| Progress 2/4 | [x] |

---

## Slide 29 — Scenario 3 ask (Stakeholder)

| Point | Status |
|-------|--------|
| VO: think beyond team… | [x] |
| Two unlocked panels remain open | [x] |
| New card; all panels still selectable | [x] |

---

## Slide 30 — Scenario 3 wrong

| Point | Status |
|-------|--------|
| Wrong VO / hint | [x] |
| Red flash + snap-back | [ ] |

---

## Slide 31 — Scenario 3 correct (Stakeholder)

| Point | Status |
|-------|--------|
| Correct VO | [x] |
| Stakeholder open + particle | [ ] |
| Progress 3/4 | [x] |

---

## Slide 32 — Scenario 4 ask (Results / final)

| Point | Status |
|-------|--------|
| VO: what success means… | [x] |
| 3 open / 1 locked visual | [x] |
| Scenario card special gold border (final) | [x] class exists |
| Anticipation cue on final vault | [ ] soft |

---

## Slide 33 — Scenario 4 wrong

| Point | Status |
|-------|--------|
| Wrong VO (speed isn’t success…) | [x] |
| Red flash + snap-back | [ ] |

---

## Slide 34 — Scenario 4 correct (vault complete)

| Point | Status |
|-------|--------|
| Results opens; all 4 glow | [ ] grand effect missing |
| Progress 4/4 | [x] |
| Gold/confetti-light particle cascade | [ ] |
| Transition to summary | [x] via Continue |

---

## Slide 35 — All values revealed / summary

| Point | Status |
|-------|--------|
| Four value cards with tick badges | [x] |
| Progress ●●●● | [x] |
| Background returns toward lobby / 360 context | [ ] still vault/lobby frame |
| Summary VO | [x] |
| ON COMPLETE: yellow nav / Lift → E2 | [x] `goToLift()` + `Lift_4k.mov` |
| Lift arrow only after VMV complete | [ ] audit early `receptionLiftUnlocked` |

---

## Implementation order (when executing)

1. **Slide 14** — poster + green hotspot expand; gate lift until summary.
2. **Slides 15–21** — visual QA only; fix only if checklist fails.
3. **Slides 22–34** — vault lab BG + glow/hand/wrong flash/snap-back/hinge/particles.
4. **Slide 35** — summary plate + confirm Lift unlock.
5. Bump cache versions; walk `?cinematic=values` and `?cinematic=vault`; flip each `[ ]` → `[x]` after visual confirm.

## Out of scope

- True Three.js in-sphere 3D vault panels / XR hands.
- Heavy particle engines (CSS/DOM bursts only).
- Redesigning Vision/Mission PPT layout already shipped.
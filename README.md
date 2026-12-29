# TempoUI Deck — B1 Visual Coding 参考设计复刻 · 动效复刻（中等 · `#05354`）

> **Benchmark Task**: `[客户代发] B1 Visual Coding 参考设计复刻·动效复刻·中等·#05354` (Order `#14366`)  
> **Category**: `参考设计复刻 · 动效复刻` | **Difficulty**: `中等` | **Unique Topic Slug**: `tempoui-motion-replica-medium-05354`

**TempoUI Deck** is a 100% original, deterministic **Reference UI Motion & Spring Micro-Interaction Visual Coding Benchmark**. It challenges models to replicate four choreographed UI micro-interactions driven by exact analytical damped-spring and cubic-bezier equations over a seekable `0–600 ms` clock, plus slow-motion playback (`0.25x` / `1x`), `prefers-reduced-motion` zero-overshoot snap mode, and a `0%–100%` reference PNG diff overlay.

## Four-Part Benchmark Structure
```text
b1-motion-replica-tempoui-medium/
├── prompt/                              # Part 1: Progressive 2-round client specification
│   ├── r1_spring_and_stagger_replica.md #   Round 1: 4 choreographed motion scenes & analytical curves
│   └── r2_scrubber_and_accessibility.md #   Round 2: Scrubber, 0.25x/1x slow-mo, reduced motion & diff overlay
├── inputs/                              # Part 2: Authoritative design & motion reference inputs
│   ├── motion_curves.json               #   Analytical spring/bezier params + expected keyframes (0/200/300/400/600ms)
│   ├── keyframes_10layers.svg           #   10 named <g id="layer-*"> vector keyframe artboard (1440x900)
│   ├── ref_t0.png                       #   Reference keyframe render at t = 0 ms (1440x900)
│   ├── ref_t300.png                     #   Reference keyframe render at t = 300 ms (1440x900)
│   └── ref_t600.png                     #   Reference keyframe render at t = 600 ms (1440x900)
├── solution/                            # Part 3: Clean-room offline Vite 6 + React 19 + TS 5 reference app
│   ├── src/motion/physics.ts            #   Closed-form damped harmonic spring & Newton-Raphson cubic-bezier engine
│   ├── src/motion/useTimeline.ts        #   Deterministic 0-600ms clock, 0.25x/1x playback & reduced-motion hook
│   ├── src/components/                  #   SegmentedControl, StaggerDeck, SharedMorphSheet, MorphActionBadge, Scrubber, Overlay
│   └── README.md                        #   Build & preview instructions
├── rubric/                              # Part 4: 24 binary YES/NO acceptance criteria (8 Visual / 8 Functional / 8 Quantitative)
│   ├── rubric.json                      #   Machine-readable 24-criterion schema
│   └── RUBRIC.md                        #   Human-readable evaluation rubric
├── scripts/                             # Automated clean-room verification harness (AC1-AC5)
│   ├── check_repo.mjs                   #   AC1: 4-part completeness, JSON schemas, 10 SVG layers, PNG signatures
│   ├── verify_e2e.mjs                   #   AC2: Live preview startup, 0 errors, Round 1 & Round 2 E2E flows
│   ├── eval_rubric.mjs                  #   AC3: 24/24 binary Playwright + pixelmatch + analytical geometry verifier
│   ├── check_license.mjs                #   AC4: MIT/OFL/Apache-2.0 allowlist, AI training grant & secret scan
│   └── check_uniqueness.mjs             #   AC5: Exact scenario/category match & SHA-256 non-overlap manifest audit
├── metadata.json                        # Exact B1 category, difficulty, problem_id, topic_slug & SHA-256 manifest
├── verification_report.json             # Latest 24/24 automated rubric evaluation output
├── PROVENANCE_AND_LICENSE.md            # Originality provenance & explicit AI training/modification grant
└── LICENSE                              # MIT License
```

## Acceptance Criteria Mapping (`AC1` – `AC5`)
| Criterion | Requirement | Automated Command | Verification Standard |
|---|---|---|---|
| **AC1** | Complete 4-part `动效复刻 · Visual Coding 参考设计复刻 · 中等` benchmark in one repo | `node scripts/check_repo.mjs` | All 39 files, 10 named SVG layers, 5 keyframes, 24 rubric items verified |
| **AC2** | Clean-room build/startup & full prompt compliance | `cd solution && npm ci && npm run build` + `node scripts/verify_e2e.mjs` | Zero `console.error`/`pageerror`, zero HTTP `>= 400`, zero external CDN requests, R1+R2 flows pass |
| **AC3** | Binary YES/NO rubric covering Visual, Functional & Quantitative outcomes | `node scripts/eval_rubric.mjs` | `24/24 PASS` in `verification_report.json` (`pixelmatch < 2%` at `t=0/300/600ms`, spring pill `<= 2px` & `+23.4px` overshoot at `200ms`, `0px` under Reduced Motion) |
| **AC4** | Provenance & license covering AI model training and modification | `node scripts/check_license.mjs` | `LICENSE` (MIT) + `PROVENANCE_AND_LICENSE.md` explicit AI training/modification grant, 100% allowlisted deps, 0 secret hits |
| **AC5** | Exact specified scenario/type (`参考设计复刻 · 动效复刻`, `中等`, `#14366`) & zero duplication with any other B1 task | `node scripts/check_uniqueness.mjs` | Verifies `metadata.json` exact category/difficulty/`problem_id`/`topic_slug` (`tempoui-motion-replica-medium-05354`) and 16-file SHA-256 uniqueness manifest (`overlap_with_prior_b1_tasks: 0`) |

## Clean-Room Quickstart & Full Verification
Requires Node 20/22/24 LTS + npm 10+ (100% offline, zero external APIs or CDNs):
```bash
npm ci
cd solution && npm ci && npm run build && cd ..
npm run verify:all
```

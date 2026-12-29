# Acceptance Rubric — TempoUI Deck (`B1 参考设计复刻 · 动效复刻 · 中等 · #05354`)

All **24 binary YES/NO criteria** (8 Visual, 8 Functional, 8 Quantitative) are automatically evaluated against the built production app (`solution/dist/`) in headless Chromium by running:

```bash
node scripts/eval_rubric.mjs
```

A submission **PASSES** if and only if **24/24** checks return `YES` (`PASS`) in `verification_report.json`.

## 1. Visual Criteria (`V-01` .. `V-08`)
| ID | Title | Binary Pass Condition (YES / NO) |
|---|---|---|
| `V-01` | 3-Timestamp Reference Pixel Fidelity | `pixelmatch(threshold=0.1)` mismatch `< 2.0%` against `inputs/ref_t0.png`, `ref_t300.png`, `ref_t600.png` |
| `V-02` | Distinct Motion States Across Keyframes | `pixelmatch(t0, t300) > 1.5%` and `pixelmatch(t300, t600) > 1.0%` |
| `V-03` | Self-Hosted SIL OFL Typography | `Inter` and `IBM Plex Mono` loaded in `document.fonts` and applied |
| `V-04` | Color Token Accuracy | Canvas `#F7F8FA`, surface `#FFFFFF`, pill `#2563EB`, idle `#0F172A`, verified `#059669` within `<= 2` RGB |
| `V-05` | Spring Waveform SVG & Playhead | Curve path, dashed `1.0` line, overshoot band, advancing playhead `cx` |
| `V-06` | Staggered 6-Tile Visual Wave Gradient | At `t=200ms`, `opacity(tile0) > opacity(tile3) > opacity(tile5) == 0`; at `t=600ms`, all 6 equal `1.0` |
| `V-07` | Shared-Element Detail Crossfade | `morph-detail` opacity `0.0` at `t=0ms` -> `1.0` at `t=600ms` |
| `V-08` | Reference Overlay Diff & 12-Col Grid | Overlay renders `/ref_t*.png`, `Diff` enables `mix-blend-mode: difference`, Grid renders 12 columns |

## 2. Functional Criteria (`F-01` .. `F-08`)
| ID | Title | Binary Pass Condition (YES / NO) |
|---|---|---|
| `F-01` | Master Timeline Scrubber Seeking | Scrubbing to `250ms` updates readout to `t = 250 ms` and syncs all 4 scenes |
| `F-02` | Keyframe Jump Buttons | Clicking `0ms`/`200ms`/`300ms`/`400ms`/`600ms` seeks cleanly with active state |
| `F-03` | Play / Pause / Reset Lifecycle | Play advances `timeMs`, Pause freezes `timeMs`, Reset restores `0ms` |
| `F-04` | `0.25x` vs `1x` Slow-Mo Playback | `0.25x` playback progresses `< 0.55x` as far as `1x` over equal wall time |
| `F-05` | Interactive Segment Click Spring | Clicking Segment 4 / Segment 3 animates pill via spring to clicked target slot |
| `F-06` | Interactive Shared-Element Toggle | Clicking `morph-toggle` reverses expand/collapse state smoothly |
| `F-07` | Action Badge 3-Phase Lifecycle | Transitions `Deploy Spec` -> `Validating XX%` -> `Verified` and resets on re-click |
| `F-08` | Reduced Motion Zero-Overshoot Snap | Toggle sets `aria-pressed=true`, `overshoot_px === 0` at `200ms`, clean snap |

## 3. Quantitative Criteria (`Q-01` .. `Q-08`)
| ID | Title | Binary Pass Condition (YES / NO) |
|---|---|---|
| `Q-01` | Analytical Spring Pill X Accuracy | Measured pill `x` within `<= 2.0px` of `motion_curves.json` at `t=0, 200, 300, 400, 600ms` |
| `Q-02` | Quantified Overshoot at `t=200ms` | Normal mode overshoot `>= 18px` past `308px`; Reduced Motion overshoot `=== 0px` |
| `Q-03` | Stagger 6-Tile Bezier Accuracy | All 6 tiles match analytical `opacity` (`<= 0.03`) and `translateY` (`<= 2.0px`) at `200ms` & `300ms` |
| `Q-04` | Shared-Element Morph BBox Accuracy | Measured `left/top/width/height` within `<= 2.0px` of spec at `0, 300, 600ms` |
| `Q-05` | Action Badge Width Accuracy | Measured width within `<= 2.0px` of `172px` (`0ms`), `248px` (`300ms`), `200px` (`600ms`) |
| `Q-06` | 6 Layout Region Geometry Accuracy | All 6 primary boxes match `layout_boxes` within `<= 2.0px` |
| `Q-07` | Zero Overflow & Zero Runtime Errors | `scrollWidth <= 1440`, `scrollHeight <= 900`, `0` console errors, `0` page errors |
| `Q-08` | 100% Offline Purity | `0` external CDN requests, `0` HTTP `>= 400` responses |

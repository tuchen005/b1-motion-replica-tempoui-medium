# Round 1 — TempoUI Deck: Reference UI Motion & Spring Micro-Interaction Replica

## Client Brief
We are shipping **TempoUI**, a Swiss-precision design system for developer productivity tools. Before engineering rolls out our motion tokens across production web apps, we need a **deterministic, pixel-accurate 1440×900 interactive motion workbench** that faithfully reproduces four choreographed UI micro-interactions from our reference specification (`inputs/motion_curves.json`), layered keyframe artboard (`inputs/keyframes_10layers.svg`), and rendered keyframe snapshots (`inputs/ref_t0.png`, `inputs/ref_t300.png`, `inputs/ref_t600.png`).

Unlike static landing-page replicas, **intermediate animation states matter just as much as the start and end states**: every component must be driven by the exact analytical damped-spring and cubic-bezier equations defined in `inputs/motion_curves.json`, indexed by a single deterministic timeline clock `t ∈ [0, 600] ms`, so any reviewer or automated harness can inspect spatial accuracy at `t = 0 ms`, `t = 200 ms`, `t = 300 ms`, `t = 400 ms`, and `t = 600 ms`.

## Functional & Visual Requirements (Round 1)

### 1. Canvas, Palette & Offline Typography
- Desktop viewport target: **`1440×900`** with zero vertical or horizontal overflow at `1440×900`.
- Color tokens (`inputs/motion_curves.json#tokens.colors`):
  - Canvas background: `#F7F8FA`
  - Elevated surface: `#FFFFFF` with `1px solid #E2E8F0` border
  - Primary ink: `#0F172A`, secondary slate: `#475569`, muted label: `#64748B`
  - Electric cobalt kinetic accent: `#2563EB`
  - Overshoot amber telemetry accent: `#D97706`
  - Verified emerald accent: `#059669`
- Typography: Self-hosted **`Inter`** (`@fontsource/inter`, weights 400/500/600/700) for UI headings/labels and **`IBM Plex Mono`** (`@fontsource/ibm-plex-mono`, weights 400/500/600) for millisecond readouts, coordinates, and curve parameters. **Zero external CDN requests** (must run 100% offline).
- Fixed architectural grid:
  - `64px` top Studio Masthead (`y: 0..64`)
  - `60px` Master Timeline Control Bar (`x: 32, y: 76, w: 1376, h: 60`)
  - `2×2` Stage Grid (`x: 32..1408, y: 152..872`, `gap: 20px`) holding the four `678×350px` micro-interaction scene cards.

### 2. Scene 1 — Spring Segmented Control (`data-testid="scene-segmented"`)
- A 4-segment control (`Overview`, `Physics`, `Tokens`, `Export`) inside a `616×52px` track (`4px` inset padding, each slot `152×44px`).
- The active pill starts on Segment 1 (`Overview`, track-local `x = 4px`) at `t = 0 ms` and transitions to Segment 3 (`Tokens`, track-local `x = 308px`, displacement `Δx = 304px`) along an **analytical underdamped harmonic spring**:
  - `stiffness k = 280`, `damping c = 20`, `mass m = 1.0` ($\omega_n \approx 16.7332\text{ rad/s}$, $\zeta \approx 0.5976$, $\omega_d \approx 13.4164\text{ rad/s}$).
  - At `t = 200 ms`, the pill must physically **overshoot** Segment 3's resting `x` by `~+23.4px` (`p(200ms) ≈ 1.0771`), then damp cleanly back into the slot by `t = 600 ms` (`|error| <= 2px`).
- Clicking any of the 4 segment buttons (`data-testid="seg-btn-0"`..`"seg-btn-3"`) must interactively animate the pill from its current slot to the clicked slot using the exact same damped-spring solver.
- Render a live analytical **Spring Waveform SVG Plot** below the control displaying the `0..600 ms` curve, dashed `1.00` resting line, amber overshoot band (`p > 1.0`), moving playhead at `t`, and real-time monospace `x`, `overshoot_px`, and `velocity` readouts.

### 3. Scene 2 — Staggered 6-Tile Reveal Deck (`data-testid="scene-stagger"`)
- A 3×2 grid of 6 motion-token tiles (`01 Spring`, `02 Bezier`, `03 Stagger`, `04 Morph`, `05 Progress`, `06 Reduced`) sitting over crisp dashed resting frames.
- Each tile `i ∈ {0..5}` animates with **`delay = i × 45 ms`** and **`duration = 320 ms`** using exact **`cubic-bezier(0.22, 1.0, 0.36, 1.0)`**:
  - `translateY`: `28px → 0px`
  - `scale`: `0.94 → 1.00`
  - `opacity`: `0.00 → 1.00`
- At `t = 200 ms`, Tile 0 must be largely visible (`opacity > 0.85`), Tile 3 midway (`0.35 < opacity < 0.65`), and Tile 5 still unstarted (`opacity === 0`). By `t = 600 ms`, all 6 tiles must reach `opacity = 1.0`, `translateY = 0px`, `scale = 1.0`.
- Include an interactive `"Replay Stagger"` button (`data-testid="replay-stagger"`).

### 4. Scene 3 — Shared-Element Card-to-Sheet Expansion (`data-testid="scene-morph"`)
- Inside a `630×268px` stage container, a single shared-element surface (`data-testid="morph-surface"`) smoothly morphs between:
  - **Collapsed Card (`p = 0`)**: `left: 16px, top: 64px, width: 288px, height: 136px, borderRadius: 16px`
  - **Expanded Detail Sheet (`p = 1`)**: `left: 12px, top: 8px, width: 606px, height: 252px, borderRadius: 20px`
- Driven by an analytical damped spring (`stiffness k = 240`, `damping c = 26`, `mass m = 1.0`) over `t ∈ [0, 600] ms`, revealing an internal token-telemetry detail body as `p` crosses `0.35 → 0.80`.
- Include an interactive `"Expand Sheet" / "Collapse Card"` toggle (`data-testid="morph-toggle"`).

### 5. Scene 4 — Morphing Action Progress Badge (`data-testid="scene-badge"`)
- A stateful action button (`data-testid="action-badge"`) choreographed across 3 phases (`0..600 ms`) with `cubic-bezier(0.4, 0.0, 0.2, 1.0)`:
  - **Phase 1 (`0–180 ms`)**: `"Deploy Spec"` obsidian pill (`width: 172px → 248px`, `#0F172A → #2563EB`).
  - **Phase 2 (`180–440 ms`)**: `"Validating XX%"` cobalt pill (`width: 248px`, `#2563EB`) with live SVG circular progress ring (`stroke-dashoffset` animating `0% → 100%`).
  - **Phase 3 (`440–600 ms`)**: `"Verified"` emerald pill (`width: 248px → 200px`, `#2563EB → #059669`) with animated SVG checkmark stroke reveal.
- Clicking the badge triggers a live replay/reset cycle; display a phase strip (`Idle · Validating · Verified`) with live width & hex telemetry.

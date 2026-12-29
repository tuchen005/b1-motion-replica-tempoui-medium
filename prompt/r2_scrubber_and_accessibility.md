# Round 2 — Deterministic Scrubber, Slow-Mo Playback, Reduced Motion & Reference Diff Overlay

## Client Follow-Up Evolution
Great progress on the four choreographed motion scenes. Now our design-review team and QA automation engineers need four workbench controls so they can inspect intermediate frames, verify accessibility compliance, and perform pixel-level sign-off directly in the browser:

### 1. Deterministic Master Timeline Scrubber (`0–600 ms`)
- Provide an interactive range scrubber (`data-testid="timeline-scrubber"`, `min=0`, `max=600`, `step=1`) that immediately seeks all four scenes to any exact millisecond `t ∈ [0, 600]` with zero animation lag or stale CSS transitions.
- Provide direct keyframe jump buttons for **`0ms`**, **`200ms`**, **`300ms`**, **`400ms`**, and **`600ms`** (`data-testid="jump-0"` .. `"jump-600"`), plus **Play / Pause** (`data-testid="play-toggle"`) and **Reset** (`data-testid="reset-btn"`).
- Support URL query parameter initialization (`?t=300&reduced=0`) so deterministic visual verification can load any timestamp directly on first paint.

### 2. `0.25x` / `1x` Slow-Motion Playback
- Provide explicit playback speed buttons for **`0.25x`** (`data-testid="speed-025"`) and **`1x`** (`data-testid="speed-100"`).
- In `0.25x` mode, advancing `requestAnimationFrame` delta time multiplies elapsed wall-clock `dt` by `0.25` (so the `600ms` sequence spans `2400ms` wall-clock time), allowing designers to visually inspect spring overshoot and tile stagger cadence.

### 3. `prefers-reduced-motion` Zero-Overshoot Snap Mode
- Respect the browser's `window.matchMedia('(prefers-reduced-motion: reduce)')` preference on mount AND expose an interactive **`Reduced Motion`** toggle (`data-testid="reduced-motion-toggle"`, `aria-pressed`).
- When Reduced Motion is active:
  - All spring overshoot is completely eliminated (`overshoot === 0px`, pill snaps directly to target slot `x` without exceeding target bounds).
  - Staggered tiles, shared-element morph sheet, and action badge snap cleanly to their resting target state (`t > 0 => p = 1`, `t === 0 => p = 0`) with zero dizzying motion.
  - Clicking Segment 3 or Expand Sheet immediately settles on the exact target coordinates without overshoot.

### 4. `0%–100%` Reference Keyframe Diff Overlay & 12-Column Guides
- In the top Studio Masthead, include a **Reference Overlay** control bar:
  - Opacity slider (`data-testid="overlay-opacity-slider"`, `0%` to `100%`, default `0%`) overlaying the nearest bundled reference PNG (`/ref_t0.png`, `/ref_t300.png`, or `/ref_t600.png` based on current `t`) locked at `1440×900` (`pointer-events: none`).
  - **`Diff`** blend-mode toggle (`data-testid="overlay-diff-toggle"`) switching the overlay `mix-blend-mode` between `normal` and `difference` so pixel deltas glow instantly.
  - **`12-Col Grid`** toggle (`data-testid="grid-toggle"`) rendering a translucent 12-column Swiss alignment guide overlay (`32px` margins, `20px` gutters) across the `1440px` stage.

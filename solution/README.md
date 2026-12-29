# TempoUI Deck — Reference Solution (`solution/`)

Clean-room, 100% offline **Vite 6 + React 19 + TypeScript 5** reference implementation for `B1 参考设计复刻 · 动效复刻 · 中等 · #05354`.

## Architecture
- `src/motion/physics.ts`: Closed-form damped harmonic spring solver (`k=280, c=20, m=1` for Segmented Pill; `k=240, c=26, m=1` for Shared Morph Sheet), Newton-Raphson `cubic-bezier` solver (`(0.22, 1, 0.36, 1)` for 6-tile Stagger; `(0.4, 0, 0.2, 1)` for Action Progress Badge), and RGB hex interpolator.
- `src/motion/useTimeline.ts`: Deterministic `0–600 ms` seekable clock with `0.25x` / `1x` playback speed, URL `?t=<ms>&reduced=<0|1>` initialization, and `prefers-reduced-motion` media query listener.
- `src/components/`: `SegmentedControl.tsx`, `StaggerDeck.tsx`, `SharedMorphSheet.tsx`, `MorphActionBadge.tsx`, `TimelineScrubber.tsx`, `MotionOverlay.tsx`.
- Self-hosted SIL OFL fonts (`@fontsource/inter`, `@fontsource/ibm-plex-mono`) — zero external CDN requests.

## Clean-Room Startup & Build
```bash
npm ci
npm run build
npx vite preview --host 127.0.0.1 --port 4173
```

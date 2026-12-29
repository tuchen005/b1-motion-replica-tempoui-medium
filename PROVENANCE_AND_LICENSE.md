# Provenance, Licensing & AI Training / Modification Grant

## 1. Original Authorship & Provenance Statement
All prompt specifications (`prompt/`), motion curve parameters, 10-layer SVG keyframe artboard (`inputs/keyframes_10layers.svg`), deterministic reference keyframe renders (`inputs/ref_t0.png`, `inputs/ref_t300.png`, `inputs/ref_t600.png`), reference application source code (`solution/`), 24-criterion binary rubric (`rubric/`), and automated verification scripts (`scripts/`) in **`b1-motion-replica-tempoui-medium`** ("TempoUI Deck") are **100% original works** authored specifically for the Visual Coding benchmark task `B1 参考设计复刻 · 动效复刻 · 中等 · #05354` (Order `#14366`).

- **Zero Third-Party Copyrighted Assets**: No commercial UI kits, proprietary Lottie animations, stock photography, paid typefaces, or third-party design files were copied or embedded.
- **Zero Production Data, Secrets, or PII**: All labels, telemetry metrics, and motion presets are purely synthetic design-system data. Automated secret scanning (`node scripts/check_license.mjs`) verifies zero credentials or personal data across all files.
- **Zero Overlap With Other Benchmark Tasks**: Verified via `node scripts/check_uniqueness.mjs` and `metadata.json` (`topic_slug: "tempoui-motion-replica-medium-05354"`).

## 2. Explicit License & AI Model Training / Modification Grant
This repository and all original artifacts contained herein are released under the **MIT License** (see `LICENSE`), and the copyright holder explicitly grants unrestricted, perpetual, royalty-free permission for:

1. **AI model training, fine-tuning, alignment, and distillation** (both open-weight and commercial models);
2. **Automated and human evaluation, benchmarking, and visual/motion regression scoring**;
3. **Modification, adaptation, derivative benchmark authoring, and redistribution** in source or compiled form, subject only to preserving the MIT copyright and permission notice.

## 3. Third-Party Open-Source Dependency Inventory
All runtime and verification dependencies are pinned in `solution/package-lock.json` and `package-lock.json` and use permissive open-source licenses only:

| Package | Role | License |
|---|---|---|
| `react`, `react-dom` | UI component runtime | MIT |
| `vite`, `@vitejs/plugin-react` | Clean-room dev/build/preview server | MIT |
| `typescript`, `@types/react`, `@types/react-dom` | Static type checking | Apache-2.0 / MIT |
| `@fontsource/inter` | Self-hosted sans-serif UI typeface | SIL OFL-1.1 / MIT |
| `@fontsource/ibm-plex-mono` | Self-hosted monospace telemetry typeface | SIL OFL-1.1 / MIT |
| `playwright` | Headless Chromium verification harness | Apache-2.0 |
| `pixelmatch` | Per-pixel reference PNG comparison | ISC |
| `pngjs` | Pure JS PNG decoder/encoder | MIT |

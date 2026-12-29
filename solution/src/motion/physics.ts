export interface SpringParams {
  stiffness: number;
  damping: number;
  mass: number;
}

export interface SpringSample {
  position: number;
  velocity: number;
}

export const TIMELINE_DURATION_MS = 600;

export const SEGMENT_SPRING: SpringParams = {
  stiffness: 280,
  damping: 20,
  mass: 1.0,
};

export const MORPH_SPRING: SpringParams = {
  stiffness: 240,
  damping: 26,
  mass: 1.0,
};

export const STAGGER_BEZIER = [0.22, 1.0, 0.36, 1.0] as const;
export const BADGE_BEZIER = [0.4, 0.0, 0.2, 1.0] as const;

export const SEGMENT_TRACK = {
  trackWidth: 616,
  trackHeight: 52,
  padding: 4,
  slotWidth: 152,
  pillHeight: 44,
  defaultStartIdx: 0,
  defaultTargetIdx: 2, // Segment 3 ("Tokens") -> local x = 4 + 2*152 = 308
} as const;

export const STAGGER_CONFIG = {
  tileCount: 6,
  delayPerTileMs: 45,
  tileDurationMs: 320,
  startTranslateY: 28,
  startScale: 0.94,
} as const;

export const MORPH_GEOMETRY = {
  collapsed: { left: 16, top: 64, width: 288, height: 136, radius: 16 },
  expanded: { left: 12, top: 8, width: 606, height: 252, radius: 20 },
} as const;

export const BADGE_GEOMETRY = {
  idleWidth: 172,
  validatingWidth: 248,
  verifiedWidth: 200,
  phase1EndMs: 180,
  phase2EndMs: 440,
  idleColor: '#0F172A',
  validatingColor: '#2563EB',
  verifiedColor: '#059669',
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Analytical closed-form damped harmonic spring response to a unit step 0 -> 1.
 */
export function evalSpring(
  tMs: number,
  params: SpringParams,
  reducedMotion = false,
): SpringSample {
  if (tMs <= 0) return { position: 0, velocity: 0 };
  if (reducedMotion) return { position: 1, velocity: 0 };

  const t = tMs / 1000;
  const { stiffness: k, damping: c, mass: m } = params;
  const wn = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  if (zeta < 1) {
    const s = Math.sqrt(1 - zeta * zeta);
    const wd = wn * s;
    const decay = Math.exp(-zeta * wn * t);
    const cosTerm = Math.cos(wd * t);
    const sinTerm = Math.sin(wd * t);
    const position = 1 - decay * (cosTerm + (zeta / s) * sinTerm);
    const velocity = decay * (wn / s) * sinTerm;
    return { position, velocity };
  }

  if (Math.abs(zeta - 1) < 1e-6) {
    const decay = Math.exp(-wn * t);
    const position = 1 - decay * (1 + wn * t);
    const velocity = decay * wn * wn * t;
    return { position, velocity };
  }

  const s = Math.sqrt(zeta * zeta - 1);
  const r1 = -wn * (zeta - s);
  const r2 = -wn * (zeta + s);
  const c1 = r2 / (r2 - r1);
  const c2 = -r1 / (r2 - r1);
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  const position = 1 - (c1 * e1 + c2 * e2);
  const velocity = -(c1 * r1 * e1 + c2 * r2 * e2);
  return { position, velocity };
}

function cubicCoord(p1: number, p2: number, s: number): number {
  const inv = 1 - s;
  return 3 * inv * inv * s * p1 + 3 * inv * s * s * p2 + s * s * s;
}

function cubicDerivative(p1: number, p2: number, s: number): number {
  const inv = 1 - s;
  return 3 * inv * inv * p1 + 6 * inv * s * (p2 - p1) + 3 * s * s * (1 - p2);
}

/**
 * Exact cubic-bezier(x1, y1, x2, y2) solver using Newton-Raphson with bisection fallback.
 */
export function evalCubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  uRaw: number,
  reducedMotion = false,
): number {
  const u = clamp(uRaw, 0, 1);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (reducedMotion) return 1;

  let lo = 0;
  let hi = 1;
  let s = u;
  for (let i = 0; i < 10; i++) {
    const x = cubicCoord(x1, x2, s) - u;
    if (Math.abs(x) < 1e-7) break;
    if (x < 0) lo = s;
    else hi = s;
    const dx = cubicDerivative(x1, x2, s);
    if (Math.abs(dx) > 1e-6) {
      const next = s - x / dx;
      s = next > lo && next < hi ? next : 0.5 * (lo + hi);
    } else {
      s = 0.5 * (lo + hi);
    }
  }
  return cubicCoord(y1, y2, s);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function lerpHex(hexA: string, hexB: string, fRaw: number): string {
  const f = clamp(fRaw, 0, 1);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerp(r1, r2, f));
  const g = Math.round(lerp(g1, g2, f));
  const b = Math.round(lerp(b1, b2, f));
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function computePillState(
  tMs: number,
  fromIdx: number,
  toIdx: number,
  reducedMotion: boolean,
) {
  const startX = SEGMENT_TRACK.padding + fromIdx * SEGMENT_TRACK.slotWidth;
  const targetX = SEGMENT_TRACK.padding + toIdx * SEGMENT_TRACK.slotWidth;
  const delta = targetX - startX;
  const sample = evalSpring(tMs, SEGMENT_SPRING, reducedMotion);
  const rawX = startX + delta * sample.position;
  // Keep visually bounded inside outer card while preserving true physical overshoot
  const x = Number(rawX.toFixed(2));
  const overshootPx =
    delta === 0
      ? 0
      : Number(Math.max(0, (sample.position - 1) * Math.abs(delta)).toFixed(2));
  return {
    startX,
    targetX,
    x,
    progress: Number(sample.position.toFixed(4)),
    velocityPxPerSec: Number((sample.velocity * delta).toFixed(1)),
    overshootPx,
  };
}

export function computeStaggerTiles(tMs: number, reducedMotion: boolean) {
  return Array.from({ length: STAGGER_CONFIG.tileCount }, (_, idx) => {
    const delayMs = idx * STAGGER_CONFIG.delayPerTileMs;
    const rawU = (tMs - delayMs) / STAGGER_CONFIG.tileDurationMs;
    const eased = reducedMotion
      ? tMs > 0
        ? 1
        : 0
      : evalCubicBezier(
          STAGGER_BEZIER[0],
          STAGGER_BEZIER[1],
          STAGGER_BEZIER[2],
          STAGGER_BEZIER[3],
          rawU,
          false,
        );
    return {
      index: idx,
      delayMs,
      eased: Number(eased.toFixed(4)),
      translateY: Number((STAGGER_CONFIG.startTranslateY * (1 - eased)).toFixed(2)),
      scale: Number((STAGGER_CONFIG.startScale + (1 - STAGGER_CONFIG.startScale) * eased).toFixed(4)),
      opacity: Number(eased.toFixed(4)),
    };
  });
}

export function computeMorphGeometry(
  tMs: number,
  expanding: boolean,
  reducedMotion: boolean,
) {
  const sample = evalSpring(tMs, MORPH_SPRING, reducedMotion);
  const rawP = expanding ? sample.position : 1 - sample.position;
  const p = reducedMotion ? (expanding ? (tMs > 0 ? 1 : 0) : tMs > 0 ? 0 : 1) : rawP;
  const c = MORPH_GEOMETRY.collapsed;
  const e = MORPH_GEOMETRY.expanded;
  const left = Number(lerp(c.left, e.left, p).toFixed(2));
  const top = Number(lerp(c.top, e.top, p).toFixed(2));
  const width = Number(lerp(c.width, e.width, p).toFixed(2));
  const height = Number(lerp(c.height, e.height, p).toFixed(2));
  const radius = Number(clamp(lerp(c.radius, e.radius, p), 12, 24).toFixed(2));
  const detailOpacity = Number(clamp((p - 0.35) / 0.45, 0, 1).toFixed(4));
  return { left, top, width, height, radius, progress: Number(p.toFixed(4)), detailOpacity };
}

export function computeBadgeState(tMs: number, reducedMotion: boolean) {
  const t = clamp(tMs, 0, TIMELINE_DURATION_MS);
  if (reducedMotion) {
    if (t <= 0) {
      return {
        phase: 'idle' as const,
        label: 'Deploy Spec',
        width: BADGE_GEOMETRY.idleWidth,
        color: BADGE_GEOMETRY.idleColor,
        ringProgress: 0,
        checkProgress: 0,
        percent: 0,
      };
    }
    return {
      phase: 'verified' as const,
      label: 'Verified',
      width: BADGE_GEOMETRY.verifiedWidth,
      color: BADGE_GEOMETRY.verifiedColor,
      ringProgress: 1,
      checkProgress: 1,
      percent: 100,
    };
  }

  const [x1, y1, x2, y2] = BADGE_BEZIER;
  if (t <= BADGE_GEOMETRY.phase1EndMs) {
    const f = evalCubicBezier(x1, y1, x2, y2, t / BADGE_GEOMETRY.phase1EndMs, false);
    const width = Number(lerp(BADGE_GEOMETRY.idleWidth, BADGE_GEOMETRY.validatingWidth, f).toFixed(2));
    const color = lerpHex(BADGE_GEOMETRY.idleColor, BADGE_GEOMETRY.validatingColor, f);
    const phase = t < 90 ? ('idle' as const) : ('validating' as const);
    return {
      phase,
      label: phase === 'idle' ? 'Deploy Spec' : 'Validating 0%',
      width,
      color,
      ringProgress: 0,
      checkProgress: 0,
      percent: 0,
    };
  }

  if (t <= BADGE_GEOMETRY.phase2EndMs) {
    const u = (t - BADGE_GEOMETRY.phase1EndMs) / (BADGE_GEOMETRY.phase2EndMs - BADGE_GEOMETRY.phase1EndMs);
    const f = evalCubicBezier(x1, y1, x2, y2, u, false);
    const percent = Math.round(f * 100);
    return {
      phase: 'validating' as const,
      label: `Validating ${percent}%`,
      width: BADGE_GEOMETRY.validatingWidth,
      color: BADGE_GEOMETRY.validatingColor,
      ringProgress: Number(f.toFixed(4)),
      checkProgress: 0,
      percent,
    };
  }

  const u = (t - BADGE_GEOMETRY.phase2EndMs) / (TIMELINE_DURATION_MS - BADGE_GEOMETRY.phase2EndMs);
  const f = evalCubicBezier(x1, y1, x2, y2, u, false);
  const width = Number(lerp(BADGE_GEOMETRY.validatingWidth, BADGE_GEOMETRY.verifiedWidth, f).toFixed(2));
  const color = lerpHex(BADGE_GEOMETRY.validatingColor, BADGE_GEOMETRY.verifiedColor, f);
  return {
    phase: 'verified' as const,
    label: 'Verified',
    width,
    color,
    ringProgress: 1,
    checkProgress: Number(f.toFixed(4)),
    percent: 100,
  };
}

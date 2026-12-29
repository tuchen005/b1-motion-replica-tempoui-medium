import React, { useMemo } from 'react';
import {
  SEGMENT_SPRING,
  TIMELINE_DURATION_MS,
  computePillState,
  evalSpring,
} from '../motion/physics';

const SEGMENTS = ['Overview', 'Physics', 'Tokens', 'Export'] as const;

interface Props {
  timeMs: number;
  fromIdx: number;
  toIdx: number;
  reducedMotion: boolean;
  onSelectSegment: (idx: number) => void;
}

export const SegmentedControl: React.FC<Props> = ({
  timeMs,
  fromIdx,
  toIdx,
  reducedMotion,
  onSelectSegment,
}) => {
  const pill = computePillState(timeMs, fromIdx, toIdx, reducedMotion);

  const chart = useMemo(() => {
    const w = 596;
    const h = 112;
    const padL = 28;
    const padR = 12;
    const padT = 12;
    const padB = 18;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxY = 1.2;
    const toX = (ms: number) => padL + (ms / TIMELINE_DURATION_MS) * plotW;
    const toY = (val: number) => padT + (1 - val / maxY) * plotH;

    const pts: string[] = [];
    const overPts: string[] = [];
    for (let ms = 0; ms <= TIMELINE_DURATION_MS; ms += 6) {
      const p = evalSpring(ms, SEGMENT_SPRING, reducedMotion).position;
      const x = toX(ms);
      const y = toY(p);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      if (p > 1) {
        overPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
    }

    const targetY = toY(1.0);
    const overArea =
      overPts.length > 1
        ? `M ${overPts[0].split(',')[0]},${targetY.toFixed(1)} L ${overPts.join(' L ')} L ${overPts[overPts.length - 1].split(',')[0]},${targetY.toFixed(1)} Z`
        : '';

    return { w, h, padL, plotW, targetY, linePath: `M ${pts.join(' L ')}`, overArea, toX, toY };
  }, [reducedMotion]);

  const activeLabelIdx = timeMs >= 100 || reducedMotion ? toIdx : fromIdx;
  const playX = chart.toX(timeMs);
  const playY = chart.toY(pill.progress);

  return (
    <section className="scene-card" data-testid="scene-segmented">
      <div className="scene-head">
        <div className="scene-title-wrap">
          <span className="scene-index">01</span>
          <h2 className="scene-title">Spring Segmented Control</h2>
        </div>
        <span className="scene-meta">k=280 · c=20 · m=1.0 (ζ=0.598)</span>
      </div>

      <div className="seg-track" data-testid="seg-track" role="tablist" aria-label="TempoUI Sections">
        <div
          className="seg-pill"
          data-testid="seg-pill"
          data-pill-x={pill.x}
          data-overshoot-px={pill.overshootPx}
          style={{ transform: `translate3d(${pill.x}px, 0, 0)` }}
        />
        {SEGMENTS.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={activeLabelIdx === idx}
            data-testid={`seg-btn-${idx}`}
            className={`seg-btn ${activeLabelIdx === idx ? 'active' : ''}`}
            onClick={() => onSelectSegment(idx)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="spring-chart-box">
        <svg
          width="100%"
          height="112"
          viewBox={`0 0 ${chart.w} ${chart.h}`}
          aria-label="Analytical spring response curve"
        >
          <line
            x1={chart.padL}
            y1={chart.targetY}
            x2={chart.padL + chart.plotW}
            y2={chart.targetY}
            stroke="#94A3B8"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text x="2" y={chart.targetY + 3} fontSize="9" fill="#64748B" fontFamily="IBM Plex Mono">
            1.0
          </text>
          <text x="2" y={chart.toY(0) + 3} fontSize="9" fill="#64748B" fontFamily="IBM Plex Mono">
            0.0
          </text>
          {chart.overArea && <path d={chart.overArea} fill="rgba(217, 119, 6, 0.16)" />}
          <path d={chart.linePath} fill="none" stroke="#2563EB" strokeWidth="2" />
          <line
            x1={playX}
            y1={8}
            x2={playX}
            y2={chart.h - 14}
            stroke={pill.overshootPx > 0 ? '#D97706' : '#0F172A'}
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          <circle
            cx={playX}
            cy={playY}
            r="4.5"
            fill={pill.overshootPx > 0 ? '#D97706' : '#2563EB'}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </svg>

        <div className="telemetry-row" data-testid="spring-telemetry">
          <span>
            pill_x: <strong>{pill.x.toFixed(1)}px</strong> (target {pill.targetX}px)
          </span>
          <span className={pill.overshootPx > 0 ? 'telemetry-overshoot' : ''}>
            overshoot: +{pill.overshootPx.toFixed(1)}px
          </span>
          <span>
            v: <strong>{pill.velocityPxPerSec.toFixed(0)} px/s</strong>
          </span>
        </div>
      </div>
    </section>
  );
};

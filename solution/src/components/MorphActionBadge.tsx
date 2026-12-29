import React from 'react';
import { computeBadgeState } from '../motion/physics';

interface Props {
  timeMs: number;
  reducedMotion: boolean;
  onTriggerAction: () => void;
}

const RING_R = 9;
const RING_C = 2 * Math.PI * RING_R;

export const MorphActionBadge: React.FC<Props> = ({
  timeMs,
  reducedMotion,
  onTriggerAction,
}) => {
  const badge = computeBadgeState(timeMs, reducedMotion);
  const ringOffset = RING_C * (1 - badge.ringProgress);
  const checkLen = 18;
  const checkOffset = checkLen * (1 - badge.checkProgress);

  return (
    <section className="scene-card" data-testid="scene-badge">
      <div className="scene-head">
        <div className="scene-title-wrap">
          <span className="scene-index">04</span>
          <h2 className="scene-title">Morphing Action Progress Badge</h2>
        </div>
        <span className="scene-meta">cubic-bezier(0.4, 0, 0.2, 1)</span>
      </div>

      <div className="badge-stage">
        <div className="badge-center-zone">
          <button
            type="button"
            className="action-badge"
            data-testid="action-badge"
            data-phase={badge.phase}
            data-badge-width={badge.width}
            data-badge-color={badge.color}
            onClick={onTriggerAction}
            style={{
              width: `${badge.width}px`,
              backgroundColor: badge.color,
            }}
          >
            {badge.phase === 'idle' && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 12h14M13 5l7 7-7 7"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {badge.phase === 'validating' && (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r={RING_R} stroke="rgba(255,255,255,0.3)" strokeWidth="2.4" />
                <circle
                  cx="12"
                  cy="12"
                  r={RING_R}
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={RING_C}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 12 12)"
                />
              </svg>
            )}
            {badge.phase === 'verified' && (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="rgba(255,255,255,0.2)" />
                <path
                  d="M7 12.5l3.2 3.2L17.2 8.8"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={checkLen}
                  strokeDashoffset={checkOffset}
                />
              </svg>
            )}
            <span>{badge.label}</span>
          </button>
        </div>

        <div className="phase-strip">
          <div className={`phase-chip ${badge.phase === 'idle' ? 'active' : 'done'}`}>
            <strong>01 Idle</strong>
            <span>0–180ms · 172px</span>
          </div>
          <div
            className={`phase-chip ${
              badge.phase === 'validating' ? 'active' : badge.phase === 'verified' ? 'done' : ''
            }`}
          >
            <strong>02 Validating</strong>
            <span>180–440ms · {badge.percent}%</span>
          </div>
          <div className={`phase-chip ${badge.phase === 'verified' ? 'done' : ''}`}>
            <strong>03 Verified</strong>
            <span>440–600ms · {badge.color}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

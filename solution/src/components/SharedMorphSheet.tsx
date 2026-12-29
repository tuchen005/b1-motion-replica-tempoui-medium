import React from 'react';
import { computeMorphGeometry } from '../motion/physics';

interface Props {
  timeMs: number;
  expanding: boolean;
  reducedMotion: boolean;
  onToggleExpand: () => void;
}

export const SharedMorphSheet: React.FC<Props> = ({
  timeMs,
  expanding,
  reducedMotion,
  onToggleExpand,
}) => {
  const geom = computeMorphGeometry(timeMs, expanding, reducedMotion);
  const isExpandedTarget = expanding ? timeMs >= 300 || reducedMotion : timeMs < 300 && !reducedMotion;

  return (
    <section className="scene-card" data-testid="scene-morph">
      <div className="scene-head">
        <div className="scene-title-wrap">
          <span className="scene-index">03</span>
          <h2 className="scene-title">Shared-Element Card-to-Sheet Morph</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="scene-meta">k=240 · c=26 · 288×136 → 606×252</span>
          <button
            type="button"
            className="ctrl-btn"
            style={{ height: 26, padding: '0 8px', fontSize: 11 }}
            data-testid="morph-toggle"
            onClick={onToggleExpand}
          >
            {isExpandedTarget ? 'Collapse Card' : 'Expand Sheet'}
          </button>
        </div>
      </div>

      <div className="morph-stage" data-testid="morph-stage">
        <div className="morph-ghost-collapsed" />
        <div
          className="morph-surface"
          data-testid="morph-surface"
          data-morph-w={geom.width}
          data-morph-h={geom.height}
          style={{
            left: `${geom.left}px`,
            top: `${geom.top}px`,
            width: `${geom.width}px`,
            height: `${geom.height}px`,
            borderRadius: `${geom.radius}px`,
          }}
        >
          <div className="morph-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="morph-badge-icon">TM</div>
              <div>
                <h3 className="morph-title">Kinetic Inspector Sheet</h3>
                <p className="morph-sub">Shared bounding-box interpolation · layoutId=&quot;spec-card&quot;</p>
              </div>
            </div>
            <span className="brand-tag">p={geom.progress.toFixed(2)}</span>
          </div>

          <div
            className="morph-detail-grid"
            data-testid="morph-detail"
            style={{ opacity: geom.detailOpacity }}
          >
            <div className="morph-metric">
              <div className="morph-metric-label">Bounding Box</div>
              <div className="morph-metric-val">
                {Math.round(geom.width)}×{Math.round(geom.height)}
              </div>
            </div>
            <div className="morph-metric">
              <div className="morph-metric-label">Corner Radius</div>
              <div className="morph-metric-val">{geom.radius.toFixed(1)}px</div>
            </div>
            <div className="morph-metric">
              <div className="morph-metric-label">Frame Budget</div>
              <div className="morph-metric-val">16.67ms (60Hz)</div>
            </div>
          </div>

          <div className="morph-footer-coords">
            <span>
              origin: ({geom.left.toFixed(1)}, {geom.top.toFixed(1)})
            </span>
            <span>mode: {reducedMotion ? 'reduced-snap' : 'spring-240/26'}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

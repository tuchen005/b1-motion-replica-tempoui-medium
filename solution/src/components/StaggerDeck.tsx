import React from 'react';
import { computeStaggerTiles } from '../motion/physics';

const TILE_META = [
  { num: '01', name: 'Spring Solver', spec: 'k=280 c=20' },
  { num: '02', name: 'Ease-Out Curve', spec: '(0.22,1,0.36,1)' },
  { num: '03', name: 'Stagger Wave', spec: 'Δt = 45ms' },
  { num: '04', name: 'Shared Morph', spec: 'k=240 c=26' },
  { num: '05', name: 'Progress Pill', spec: '3-Phase SVG' },
  { num: '06', name: 'Reduced Snap', spec: '0px overshoot' },
] as const;

interface Props {
  timeMs: number;
  reducedMotion: boolean;
  onReplay: () => void;
}

export const StaggerDeck: React.FC<Props> = ({ timeMs, reducedMotion, onReplay }) => {
  const tiles = computeStaggerTiles(timeMs, reducedMotion);

  return (
    <section className="scene-card" data-testid="scene-stagger">
      <div className="scene-head">
        <div className="scene-title-wrap">
          <span className="scene-index">02</span>
          <h2 className="scene-title">Staggered 6-Tile Reveal Deck</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="scene-meta">45ms stagger · 320ms bezier</span>
          <button
            type="button"
            className="ctrl-btn"
            style={{ height: 26, padding: '0 8px', fontSize: 11 }}
            data-testid="replay-stagger"
            onClick={onReplay}
          >
            Replay
          </button>
        </div>
      </div>

      <div className="stagger-grid">
        {tiles.map((tile, idx) => {
          const meta = TILE_META[idx];
          return (
            <div key={meta.num} className="stagger-slot">
              <div
                className="stagger-tile"
                data-testid={`stagger-tile-${idx}`}
                data-eased={tile.eased}
                data-translate-y={tile.translateY}
                style={{
                  opacity: tile.opacity,
                  transform: `translate3d(0, ${tile.translateY}px, 0) scale(${tile.scale})`,
                }}
              >
                <div className="tile-top">
                  <span className="tile-num">{meta.num}</span>
                  <span className="tile-delay">+{tile.delayMs}ms</span>
                </div>
                <div>
                  <div className="tile-name">{meta.name}</div>
                  <div className="tile-val">{meta.spec}</div>
                </div>
                <div className="tile-bar-bg">
                  <div className="tile-bar-fill" style={{ width: `${Math.round(tile.eased * 100)}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

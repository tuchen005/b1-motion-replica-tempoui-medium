import React, { useCallback, useEffect, useState } from 'react';
import {
  SEGMENT_TRACK,
  computeBadgeState,
  computeMorphGeometry,
  computePillState,
  computeStaggerTiles,
} from './motion/physics';
import { useTimeline } from './motion/useTimeline';
import { TimelineScrubber } from './components/TimelineScrubber';
import { SegmentedControl } from './components/SegmentedControl';
import { StaggerDeck } from './components/StaggerDeck';
import { SharedMorphSheet } from './components/SharedMorphSheet';
import { MorphActionBadge } from './components/MorphActionBadge';
import { MotionOverlay } from './components/MotionOverlay';

declare global {
  interface Window {
    __TEMPO_UI__?: {
      getState: () => Record<string, unknown>;
      seek: (ms: number) => void;
    };
  }
}

export const App: React.FC = () => {
  const tl = useTimeline();
  const [fromIdx, setFromIdx] = useState<number>(SEGMENT_TRACK.defaultStartIdx);
  const [toIdx, setToIdx] = useState<number>(SEGMENT_TRACK.defaultTargetIdx);
  const [morphExpanding, setMorphExpanding] = useState<boolean>(true);
  const [overlayOpacity, setOverlayOpacity] = useState<number>(0);
  const [diffMode, setDiffMode] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(false);

  const handleSelectSegment = useCallback(
    (nextIdx: number) => {
      if (nextIdx === toIdx && tl.timeMs === 0) {
        if (tl.reducedMotion) {
          tl.seek(600);
        } else {
          tl.togglePlay();
        }
        return;
      }
      const currentVisualIdx = tl.timeMs >= 100 || tl.reducedMotion ? toIdx : fromIdx;
      setFromIdx(currentVisualIdx);
      setToIdx(nextIdx);
      if (tl.reducedMotion) {
        tl.seek(600);
      } else {
        tl.reset();
        setTimeout(() => tl.togglePlay(), 0);
      }
    },
    [fromIdx, toIdx, tl],
  );

  const handleReplay = useCallback(() => {
    if (tl.reducedMotion) {
      tl.seek(600);
      return;
    }
    tl.reset();
    setTimeout(() => tl.togglePlay(), 0);
  }, [tl]);

  const handleToggleMorph = useCallback(() => {
    setMorphExpanding((prev) => !prev);
    if (tl.reducedMotion) {
      tl.seek(600);
    } else {
      tl.reset();
      setTimeout(() => tl.togglePlay(), 0);
    }
  }, [tl]);

  const handleTriggerAction = useCallback(() => {
    if (tl.timeMs >= 600) {
      tl.reset();
    } else if (tl.reducedMotion) {
      tl.seek(600);
    } else {
      tl.togglePlay();
    }
  }, [tl]);

  useEffect(() => {
    window.__TEMPO_UI__ = {
      seek: tl.seek,
      getState: () => ({
        timeMs: tl.timeMs,
        isPlaying: tl.isPlaying,
        speed: tl.speed,
        reducedMotion: tl.reducedMotion,
        fromIdx,
        toIdx,
        morphExpanding,
        pill: computePillState(tl.timeMs, fromIdx, toIdx, tl.reducedMotion),
        stagger: computeStaggerTiles(tl.timeMs, tl.reducedMotion),
        morph: computeMorphGeometry(tl.timeMs, morphExpanding, tl.reducedMotion),
        badge: computeBadgeState(tl.timeMs, tl.reducedMotion),
      }),
    };
  }, [tl, fromIdx, toIdx, morphExpanding]);

  return (
    <main className="studio-shell" data-testid="studio-shell">
      <header className="masthead" data-testid="masthead">
        <div className="brand-group">
          <div className="brand-mark">TU</div>
          <h1 className="brand-title">TempoUI Deck</h1>
          <span className="brand-tag">B1 Motion Spec · #05354</span>
          <span className="brand-sub">Deterministic Spring &amp; Keyframe Reference Replica</span>
        </div>

        <div className="masthead-controls">
          <label className="overlay-slider-box">
            <span>Ref Overlay</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={overlayOpacity}
              data-testid="overlay-opacity-slider"
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
            />
            <span className="mono-val">{overlayOpacity}%</span>
          </label>

          <button
            type="button"
            className={`ctrl-btn ${diffMode ? 'active' : ''}`}
            data-testid="overlay-diff-toggle"
            aria-pressed={diffMode}
            onClick={() => setDiffMode((v) => !v)}
          >
            Diff
          </button>

          <button
            type="button"
            className={`ctrl-btn ${showGrid ? 'active' : ''}`}
            data-testid="grid-toggle"
            aria-pressed={showGrid}
            onClick={() => setShowGrid((v) => !v)}
          >
            12-Col Grid
          </button>

          <button
            type="button"
            className={`ctrl-btn ${tl.reducedMotion ? 'active-amber' : ''}`}
            data-testid="reduced-motion-toggle"
            aria-pressed={tl.reducedMotion}
            onClick={() => tl.setReducedMotion(!tl.reducedMotion)}
          >
            {tl.reducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion'}
          </button>
        </div>
      </header>

      <TimelineScrubber
        timeMs={tl.timeMs}
        isPlaying={tl.isPlaying}
        speed={tl.speed}
        onSeek={tl.seek}
        onTogglePlay={tl.togglePlay}
        onReset={tl.reset}
        onSetSpeed={tl.setSpeed}
      />

      <div className="stage-grid" data-testid="stage-grid">
        <SegmentedControl
          timeMs={tl.timeMs}
          fromIdx={fromIdx}
          toIdx={toIdx}
          reducedMotion={tl.reducedMotion}
          onSelectSegment={handleSelectSegment}
        />
        <StaggerDeck
          timeMs={tl.timeMs}
          reducedMotion={tl.reducedMotion}
          onReplay={handleReplay}
        />
        <SharedMorphSheet
          timeMs={tl.timeMs}
          expanding={morphExpanding}
          reducedMotion={tl.reducedMotion}
          onToggleExpand={handleToggleMorph}
        />
        <MorphActionBadge
          timeMs={tl.timeMs}
          reducedMotion={tl.reducedMotion}
          onTriggerAction={handleTriggerAction}
        />
      </div>

      <MotionOverlay
        timeMs={tl.timeMs}
        opacityPct={overlayOpacity}
        diffMode={diffMode}
        showGrid={showGrid}
      />
    </main>
  );
};

export default App;

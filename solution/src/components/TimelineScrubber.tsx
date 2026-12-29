import React from 'react';
import { TIMELINE_DURATION_MS } from '../motion/physics';
import type { PlaybackSpeed } from '../motion/useTimeline';

const KEYFRAMES = [0, 200, 300, 400, 600] as const;

interface Props {
  timeMs: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  onSeek: (ms: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onSetSpeed: (s: PlaybackSpeed) => void;
}

export const TimelineScrubber: React.FC<Props> = ({
  timeMs,
  isPlaying,
  speed,
  onSeek,
  onTogglePlay,
  onReset,
  onSetSpeed,
}) => {
  return (
    <div className="timeline-bar" data-testid="timeline-bar">
      <button type="button" className="play-btn" data-testid="play-toggle" onClick={onTogglePlay}>
        {isPlaying ? 'Pause' : 'Play'}
      </button>

      <button type="button" className="ctrl-btn" data-testid="reset-btn" onClick={onReset}>
        Reset
      </button>

      <div className="speed-group" role="group" aria-label="Playback speed">
        <button
          type="button"
          className={`speed-btn ${speed === 0.25 ? 'active' : ''}`}
          data-testid="speed-025"
          aria-pressed={speed === 0.25}
          onClick={() => onSetSpeed(0.25)}
        >
          0.25x
        </button>
        <button
          type="button"
          className={`speed-btn ${speed === 1 ? 'active' : ''}`}
          data-testid="speed-100"
          aria-pressed={speed === 1}
          onClick={() => onSetSpeed(1)}
        >
          1x
        </button>
      </div>

      <div className="scrubber-wrap">
        <input
          type="range"
          min={0}
          max={TIMELINE_DURATION_MS}
          step={1}
          value={Math.round(timeMs)}
          aria-label="Master motion timeline milliseconds"
          data-testid="timeline-scrubber"
          className="scrubber-input"
          onChange={(e) => onSeek(Number(e.target.value))}
        />
      </div>

      <div className="jump-group">
        {KEYFRAMES.map((kf) => (
          <button
            key={kf}
            type="button"
            data-testid={`jump-${kf}`}
            className={`jump-btn ${Math.round(timeMs) === kf ? 'active' : ''}`}
            onClick={() => onSeek(kf)}
          >
            {kf}ms
          </button>
        ))}
      </div>

      <div className="time-readout" data-testid="time-readout">
        t = {Math.round(timeMs)} ms
      </div>
    </div>
  );
};

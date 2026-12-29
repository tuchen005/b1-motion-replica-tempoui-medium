import { useCallback, useEffect, useRef, useState } from 'react';
import { TIMELINE_DURATION_MS, clamp } from './physics';

export type PlaybackSpeed = 0.25 | 1;

export interface TimelineState {
  timeMs: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  reducedMotion: boolean;
  seek: (ms: number) => void;
  togglePlay: () => void;
  reset: () => void;
  setSpeed: (s: PlaybackSpeed) => void;
  setReducedMotion: (v: boolean) => void;
}

function readInitialQuery() {
  const params = new URLSearchParams(window.location.search);
  const tParam = params.get('t');
  const parsedT = tParam !== null ? Number(tParam) : 0;
  const initialTime = Number.isFinite(parsedT) ? clamp(parsedT, 0, TIMELINE_DURATION_MS) : 0;

  const rParam = params.get('reduced');
  let initialReduced = false;
  if (rParam === '1' || rParam === 'true') {
    initialReduced = true;
  } else if (rParam === '0' || rParam === 'false') {
    initialReduced = false;
  } else if (typeof window.matchMedia === 'function') {
    initialReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  return { initialTime, initialReduced };
}

export function useTimeline(): TimelineState {
  const init = useRef(readInitialQuery());
  const [timeMs, setTimeMs] = useState<number>(init.current.initialTime);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeedState] = useState<PlaybackSpeed>(1);
  const [reducedMotion, setReducedMotionState] = useState<boolean>(init.current.initialReduced);

  const rafRef = useRef<number | null>(null);
  const lastStampRef = useRef<number | null>(null);
  const speedRef = useRef<PlaybackSpeed>(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotionState(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastStampRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastStampRef.current === null) {
        lastStampRef.current = now;
      }
      const wallDt = now - lastStampRef.current;
      lastStampRef.current = now;
      const scaledDt = wallDt * speedRef.current;

      setTimeMs((prev) => {
        const next = prev + scaledDt;
        if (next >= TIMELINE_DURATION_MS) {
          setIsPlaying(false);
          return TIMELINE_DURATION_MS;
        }
        return Number(next.toFixed(1));
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastStampRef.current = null;
    };
  }, [isPlaying]);

  const seek = useCallback((ms: number) => {
    setIsPlaying(false);
    setTimeMs(clamp(Math.round(ms), 0, TIMELINE_DURATION_MS));
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((playing) => {
      if (!playing) {
        setTimeMs((prev) => (prev >= TIMELINE_DURATION_MS ? 0 : prev));
      }
      return !playing;
    });
  }, []);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setTimeMs(0);
  }, []);

  const setSpeed = useCallback((s: PlaybackSpeed) => {
    setSpeedState(s);
  }, []);

  const setReducedMotion = useCallback((v: boolean) => {
    setReducedMotionState(v);
  }, []);

  return {
    timeMs,
    isPlaying,
    speed,
    reducedMotion,
    seek,
    togglePlay,
    reset,
    setSpeed,
    setReducedMotion,
  };
}

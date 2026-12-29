import React from 'react';

interface Props {
  timeMs: number;
  opacityPct: number;
  diffMode: boolean;
  showGrid: boolean;
}

function selectRefImage(timeMs: number): string {
  if (timeMs < 150) return '/ref_t0.png';
  if (timeMs < 450) return '/ref_t300.png';
  return '/ref_t600.png';
}

export const MotionOverlay: React.FC<Props> = ({
  timeMs,
  opacityPct,
  diffMode,
  showGrid,
}) => {
  const src = selectRefImage(timeMs);

  return (
    <>
      {opacityPct > 0 && (
        <img
          src={src}
          alt={`Reference motion frame ${src}`}
          className="ref-overlay-img"
          data-testid="ref-overlay-img"
          style={{
            opacity: opacityPct / 100,
            mixBlendMode: diffMode ? 'difference' : 'normal',
          }}
        />
      )}
      {showGrid && (
        <div className="grid-overlay" data-testid="grid-overlay" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="grid-col-guide" />
          ))}
        </div>
      )}
    </>
  );
};

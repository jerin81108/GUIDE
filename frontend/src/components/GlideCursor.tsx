import React from 'react';
import { PipelineOutput } from '../types/glide';

interface GlideCursorProps {
  output: PipelineOutput | null;
  paused: boolean;
  visible: boolean;
}

export const GlideCursor: React.FC<GlideCursorProps> = ({ output, paused, visible }) => {
  if (!visible || !output) return null;

  const size = 56;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dwellOffset = circumference * (1 - Math.min(1, Math.max(0, output.dwellProgress)));
  const blinkOffset = circumference * (1 - Math.min(1, Math.max(0, output.blinkProgress)));

  return (
    <div
      data-glide-ignore="true"
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999]"
      style={{
        transform: `translate3d(${output.screenX - size / 2}px, ${output.screenY - size / 2}px, 0)`,
      }}
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 overflow-visible">
          {/* Outer track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="rgba(6, 11, 24, 0.25)"
            stroke={paused ? 'rgba(148, 163, 184, 0.45)' : 'rgba(34, 211, 238, 0.3)'}
            strokeWidth={strokeWidth}
          />
          {/* Dwell progress ring */}
          {!paused && output.dwellProgress > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#22d3ee"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={dwellOffset}
              strokeLinecap="round"
            />
          )}
          {/* Blink progress inner ring */}
          {!paused && output.blinkProgress > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius - 6}
              fill="none"
              stroke="#a78bfa"
              strokeWidth={3}
              strokeDasharray={circumference}
              strokeDashoffset={blinkOffset}
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Center high-contrast reticle */}
        <span
          className={`absolute h-3.5 w-3.5 rounded-full border-2 border-slate-950 ${
            paused ? 'bg-slate-400' : 'bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.9)]'
          }`}
        />

        {/* Gesture indicators */}
        {(output.mouthActive || output.browActive) && !paused && (
          <span className="absolute -bottom-6 whitespace-nowrap rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
            {output.mouthActive ? 'SPEAK' : 'DELETE'}
          </span>
        )}
      </div>
    </div>
  );
};

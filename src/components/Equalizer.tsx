import { memo } from 'react';

interface EqualizerProps {
  bars?: number;
  playing?: boolean;
  className?: string;
}

/**
 * Animated EQ bars. Purely visual — driven by the real play/pause state so it
 * freezes instantly when YouTube pauses.
 */
export const Equalizer = memo(function Equalizer({ bars = 5, playing = false, className = '' }: EqualizerProps) {
  return (
    <div className={`flex items-end gap-[2px] ${className}`} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={`h-full w-[3px] rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.7)] ${playing ? 'eq-bar' : 'eq-static'}`}
          style={{
            animationDuration: `${0.75 + (i % 5) * 0.14}s`,
            animationDelay: `${(i % 7) * -0.13}s`,
          }}
        />
      ))}
    </div>
  );
});

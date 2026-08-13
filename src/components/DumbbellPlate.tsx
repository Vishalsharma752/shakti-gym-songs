import { memo } from 'react';
import { YTThumb } from './YTThumb';

interface DumbbellPlateProps {
  videoId: string | null;
  title: string;
  playing: boolean;
  className?: string;
}

/**
 * Heavyweight 25KG Olympic Dumbbell/Barbell Plate featuring a rotating disc engine,
 * metallic rim, 4 ergonomic weight grips, and embedded song thumbnail artwork.
 */
export const DumbbellPlate = memo(function DumbbellPlate({ videoId, title, playing, className = '' }: DumbbellPlateProps) {
  return (
    <div className={`relative aspect-square w-full max-w-[320px] shrink-0 sm:max-w-[360px] ${className}`}>
      {/* Dynamic ambient platinum glow behind plate when playing */}
      <div
        className={`absolute inset-0 rounded-full bg-white/20 blur-[45px] transition-opacity duration-1000 ${
          playing ? 'opacity-100' : 'opacity-20'
        }`}
      />

      {/* Rotating Disc & Full-Bleed Artwork Assembly (Ultra-thin border, no thick black edge) */}
      <div
        className={`relative h-full w-full overflow-hidden rounded-full border border-white/30 p-0 shadow-[0_10px_30px_rgba(0,0,0,0.8)] ${
          playing ? 'spin-plate-active' : 'spin-plate-paused'
        }`}
      >
        {/* Full-bleed Song Thumbnail Artwork */}
        <div className="relative h-full w-full overflow-hidden rounded-full bg-coal-900">
          {videoId ? (
            <YTThumb
              key={videoId}
              id={videoId}
              variant="artwork"
              alt={title || 'Track thumbnail'}
              imgClassName="h-full w-full object-cover scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-coal-900">
              <span className="animate-pulse font-mono text-[9px] tracking-widest text-ash">
                SYNCING
              </span>
            </div>
          )}

          {/* Concentric Vinyl Sound Grooves & Sheen Overlay over Artwork */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 300 300" aria-hidden="true">
            {/* Fine Vinyl Record Grooves */}
            <circle cx="150" cy="150" r="144" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
            <circle cx="150" cy="150" r="136" fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth="1" />
            <circle cx="150" cy="150" r="126" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="6 3" />
            <circle cx="150" cy="150" r="114" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1" />
            <circle cx="150" cy="150" r="98" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

            {/* Record Rim Marker Dot */}
            <circle cx="150" cy="14" r="3.5" fill="rgba(255,255,255,0.95)" />
          </svg>

          {/* Glossy Specular Reflection Highlights */}
          <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-black/20 via-white/15 to-transparent" />

          {/* Minimal Center Spindle Pin Dot */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative flex h-[14%] w-[14%] min-h-[6px] min-w-[6px] max-h-[20px] max-w-[20px] items-center justify-center rounded-full border border-white/70 bg-gradient-to-br from-[#e2e8f0] via-[#4b5563] to-[#0f172a] shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
              <div className="h-[40%] w-[40%] rounded-full bg-coal-950" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

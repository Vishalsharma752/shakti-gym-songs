import { DumbbellPlate } from './DumbbellPlate';
import { Equalizer } from './Equalizer';
import { ExternalIcon } from './icons';

interface NowPlayingProps {
  title: string;
  author: string;
  videoId: string | null;
  index: number;
  count: number;
  playing: boolean;
  buffering: boolean;
}

export function NowPlaying({
  title,
  author,
  videoId,
  index,
  count,
  playing,
  buffering,
}: NowPlayingProps) {
  const status = buffering ? 'BUFFERING' : playing ? 'PLAYING' : 'PAUSED';

  return (
    <div className="relative flex flex-col items-center gap-8 md:flex-row md:items-center md:gap-12">
      {/* Rotating Dumbbell Weight Plate with embedded track thumbnail */}
      <DumbbellPlate
        videoId={videoId}
        title={title}
        playing={playing}
      />

      {/* Track meta */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`h-2 w-2 rounded-full ${
              buffering ? 'animate-pulse bg-heat' : playing ? 'animate-pulse bg-ember' : 'bg-dim'
            }`}
          />
          <span className="font-mono text-[10px] tracking-[0.35em] text-ash">
            NOW PLAYING — {status}
          </span>
          <span className="rounded-[3px] border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] tracking-[0.2em] text-bone/80">
            TRK {String(index + 1).padStart(2, '0')}/{String(count).padStart(2, '0')}
          </span>
          <Equalizer bars={5} playing={playing} className="h-3.5" />
        </div>

        <h1
          key={videoId ?? 'none'}
          title={title}
          className="fade-up mt-4 line-clamp-3 font-display text-4xl uppercase leading-[0.95] tracking-wide text-bone sm:text-5xl xl:text-[4.2rem]"
        >
          {title || (
            <span className="inline-block animate-pulse text-dim">Loading track title…</span>
          )}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-ash">
            {author || (videoId ? '' : '—')}
            {!author && videoId && (
              <span className="animate-pulse text-dim">fetching channel…</span>
            )}
          </span>

          {videoId && (
            <a
              href={`https://www.youtube.com/watch?v=${videoId}`}
              target="_blank"
              rel="noreferrer"
              title="Open this exact video on YouTube"
              className="rounded-[3px] border border-white/15 px-2 py-1 font-mono text-[9px] tracking-[0.16em] text-dim transition-colors hover:border-ember/60 hover:text-ember"
            >
              ID {videoId}
            </a>
          )}

          {videoId && (
            <a
              href={`https://www.youtube.com/watch?v=${videoId}`}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-dim transition-colors hover:text-ember"
            >
              WATCH ON YOUTUBE
              <ExternalIcon className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

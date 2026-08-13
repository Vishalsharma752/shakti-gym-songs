import { formatTime, formatTotal, type Track } from '../lib/youtube';
import { Equalizer } from './Equalizer';
import { YTThumb } from './YTThumb';

interface PlaylistPanelProps {
  tracks: Track[];
  activeIndex: number;
  playing: boolean;
  playlistTitle: string | null;
  owner: string | null;
  hasKey?: boolean;
  onPlayTrack: (index: number) => void;
  onRetryTrack: (id: string) => void;
  onRetryFailed: () => void;
}

export function PlaylistPanel({
  tracks,
  activeIndex,
  playing,
  playlistTitle,
  owner,
  hasKey,
  onPlayTrack,
  onRetryTrack,
  onRetryFailed,
}: PlaylistPanelProps) {
  const syncedCount = tracks.filter((t) => t.title !== '').length;
  const failedCount = tracks.filter((t) => t.failed).length;
  const knownTotal = tracks.reduce((acc, t) => acc + t.duration, 0);

  return (
    <aside className="flex max-h-[72vh] min-h-0 flex-col border-t border-white/10 bg-transparent lg:max-h-none lg:border-l lg:border-t-0">
      {/* panel header */}
      <div className="shrink-0 border-b border-white/[0.07] px-4 py-4 lg:px-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl uppercase tracking-[0.08em] text-bone">
            Session Queue
          </h2>
          <span
            className={`font-mono text-[10px] tracking-[0.2em] ${
              syncedCount === tracks.length && tracks.length > 0 ? 'text-white font-semibold' : 'text-dim'
            }`}
          >
            {syncedCount}/{tracks.length} SYNCED
          </span>
        </div>
        <p
          className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.22em] text-ash"
          title={playlistTitle ?? undefined}
        >
          {playlistTitle ?? 'YouTube playlist · live sync'}
          {owner ? ` — ${owner}` : ''}
        </p>
        <p className="mt-0.5 font-mono text-[10px] tracking-[0.22em] text-dim">
          {tracks.length} TRACKS
          {knownTotal > 0 ? ` · ${formatTotal(knownTotal)}` : ' · RUNTIME SYNCING'}
        </p>

        {failedCount > 0 && (
          <button
            type="button"
            onClick={onRetryFailed}
            className="mt-2 w-full rounded-[4px] border border-white/40 bg-white/10 px-3 py-1.5 font-mono text-[9px] tracking-[0.22em] text-white transition-colors hover:bg-white hover:text-coal-950"
          >
            RETRY {failedCount} FAILED METADATA LOOKUP{failedCount > 1 ? 'S' : ''}
          </button>
        )}
      </div>

      {/* track list */}
      <ol className="queue-scroll min-h-0 flex-1 overflow-y-auto">
        {tracks.map((t) => {
          const active = t.index === activeIndex;
          const state = t.failed ? 'failed' : t.title !== '' ? 'ready' : 'loading';
          return (
            <li key={`${t.id}-${t.index}`}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => onPlayTrack(t.index)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    onPlayTrack(t.index);
                  }
                }}
                title={`${t.title || `YouTube video ${t.id}`} · ID ${t.id}`}
                className={`group relative flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors lg:px-5 ${
                  active ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                }`}
              >
                {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />}

                <span className="flex w-7 shrink-0 justify-center">
                  {active ? (
                    <Equalizer bars={4} playing={playing} className="h-3.5" />
                  ) : (
                    <span className="font-mono text-[11px] text-dim transition-colors group-hover:text-ash">
                      {String(t.index + 1).padStart(2, '0')}
                    </span>
                  )}
                </span>

                {/* real YouTube thumbnail — fallback chain, never broken */}
                <YTThumb
                  id={t.id}
                  variant="list"
                  alt={t.title || `Thumbnail for YouTube video ${t.id}`}
                  className={`h-10 w-[60px] shrink-0 rounded-[3px] border transition-opacity ${
                    active
                      ? 'border-white/60 opacity-100 shadow-[0_0_8px_rgba(255,255,255,0.2)]'
                      : 'border-white/10 opacity-75 group-hover:opacity-100'
                  }`}
                />

                <span className="min-w-0 flex-1">
                  {state === 'loading' && (
                    <>
                      <span className="block h-3 w-3/4 animate-pulse rounded-sm bg-white/10" />
                      <span className="mt-1.5 block h-2.5 w-1/2 animate-pulse rounded-sm bg-white/5" />
                    </>
                  )}
                  {state === 'ready' && (
                    <>
                      <span
                        className={`block truncate text-[13px] font-medium ${
                          active ? 'text-white font-semibold' : 'text-bone'
                        }`}
                      >
                        {t.title}
                      </span>
                      <span className="block truncate text-[11px] text-dim">
                        {t.author || `ID ${t.id}`}
                      </span>
                    </>
                  )}
                  {state === 'failed' && (
                    <>
                      <span className="block truncate font-mono text-[10px] tracking-[0.18em] text-white/80">
                        METADATA UNAVAILABLE
                      </span>
                      <span className="block truncate text-[11px] text-dim">
                        Retry fetches the real title from YouTube
                      </span>
                    </>
                  )}
                </span>

                {state === 'failed' ? (
                  <button
                    type="button"
                    aria-label={`Retry metadata for video ${t.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRetryTrack(t.id);
                    }}
                    className="shrink-0 rounded-[3px] border border-white/40 bg-white/10 px-2 py-1 font-mono text-[9px] tracking-[0.18em] text-white transition-colors hover:bg-white hover:text-coal-950"
                  >
                    RETRY
                  </button>
                ) : (
                  <span className="shrink-0 font-mono text-[10px] tracking-wider text-dim">
                    {t.duration > 0 ? (
                      formatTime(t.duration)
                    ) : state === 'ready' || active ? (
                      <span className="animate-pulse">···</span>
                    ) : (
                      <span className="animate-pulse opacity-50">···</span>
                    )}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

import type { EngineStatus } from '../hooks/useYouTubeEngine';
import { PLAYLIST_URL } from '../lib/youtube';
import { Equalizer } from './Equalizer';
import { ExternalIcon, LogoMark } from './icons';

interface BootOverlayProps {
  status: EngineStatus;
  error: string | null;
}

export function BootOverlay({ status, error }: BootOverlayProps) {
  const isError = status === 'error';
  const label =
    status === 'booting'
      ? 'CONNECTING TO YOUTUBE ENGINE…'
      : 'LOADING PLAYLIST INTO PLAYER…';

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-7 bg-coal-950 px-6">
      <LogoMark className="boot-pulse h-12 w-12 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]" />

      <div className="text-center">
        <div className="flex items-center justify-center font-hindi text-4xl font-bold text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
          <span>शक्ति</span>
        </div>
        <div className="mt-2 font-mono text-[10px] tracking-[0.4em] text-dim uppercase">
          GYM SESSION PLAYER · शक्ति
        </div>
      </div>

      {isError ? (
        <div className="max-w-md text-center">
          <p className="font-mono text-xs leading-relaxed tracking-[0.12em] text-white">
            {error ?? 'Unknown engine fault.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-[4px] border border-white/60 bg-white/10 px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-coal-950"
            >
              RETRY
            </button>
            <a
              href={PLAYLIST_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-[4px] border border-white/15 px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-ash transition-colors hover:border-white/40 hover:text-bone"
            >
              OPEN PLAYLIST ON YOUTUBE
              <ExternalIcon className="h-3 w-3" />
            </a>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <Equalizer bars={9} playing className="h-8" />
          <p className="animate-pulse font-mono text-[10px] tracking-[0.3em] text-ash">{label}</p>
        </div>
      )}
    </div>
  );
}

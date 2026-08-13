import { useCallback, useEffect, useRef, useState } from 'react';
import { BackgroundVideo } from './components/BackgroundVideo';
import { BootOverlay } from './components/BootOverlay';
import { ExternalIcon, LogoMark } from './components/icons';
import { PlayerDock } from './components/PlayerDock';
import { Toasts, type Toast } from './components/Toasts';
import { useYouTubeEngine } from './hooks/useYouTubeEngine';
import { PLAYLIST_ID, PLAYLIST_URL, thumbUrl } from './lib/youtube';

export default function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const pushToast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4600);
  }, []);

  const engine = useYouTubeEngine(pushToast);
  const engineRef = useRef(engine);
  engineRef.current = engine;

  const ready = engine.status === 'ready';
  const activeTrack = engine.tracks[engine.index];
  const title = engine.current?.title || activeTrack?.title || '';
  const author = engine.current?.author || activeTrack?.author || '';
  const videoId = engine.current?.id || activeTrack?.id || null;

  /* ---------------- keyboard transport ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, [contenteditable="true"]')) return;
      const eng = engineRef.current;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          eng.toggle();
          break;
        case 'ArrowRight':
          if (eng.duration > 0) eng.seek(Math.min(eng.duration, eng.currentTime + 5));
          break;
        case 'ArrowLeft':
          eng.seek(Math.max(0, eng.currentTime - 5));
          break;
        case 'ArrowUp':
          e.preventDefault();
          eng.setVolume(eng.volume + 5);
          break;
        case 'ArrowDown':
          e.preventDefault();
          eng.setVolume(eng.volume - 5);
          break;
        case 'KeyN':
          eng.next();
          break;
        case 'KeyP':
          eng.prev();
          break;
        case 'KeyM':
          eng.toggleMute();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------------- document title ---------------- */
  useEffect(() => {
    document.title = title
      ? `${engine.playing ? '▶ ' : ''}${title} · शक्ति`
      : 'शक्ति · Gym Session Player';
  }, [title, engine.playing]);

  /* ---------------- media session (lock-screen controls) ---------------- */
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => engineRef.current.toggle());
      ms.setActionHandler('pause', () => engineRef.current.toggle());
      ms.setActionHandler('previoustrack', () => engineRef.current.prev());
      ms.setActionHandler('nexttrack', () => engineRef.current.next());
    } catch {
      /* unsupported handlers are fine */
    }
    return () => {
      try {
        ms.setActionHandler('play', null);
        ms.setActionHandler('pause', null);
        ms.setActionHandler('previoustrack', null);
        ms.setActionHandler('nexttrack', null);
      } catch {
        /* ignore */
      }
    };
  }, []);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !videoId) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || 'Unknown track',
        artist: author || 'YouTube',
        album: engine.playlistTitle ?? 'शक्ति session',
        artwork: [{ src: thumbUrl(videoId), sizes: '480x360', type: 'image/jpeg' }],
      });
      navigator.mediaSession.playbackState = engine.playing ? 'playing' : 'paused';
    } catch {
      /* ignore */
    }
  }, [videoId, title, author, engine.playing, engine.playlistTitle]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-coal-950 font-sans text-bone lg:h-dvh lg:overflow-hidden">
      <BackgroundVideo playing={engine.playing} />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        {/* ---------------- header ---------------- */}
        <header className="flex h-16 shrink-0 items-center justify-between bg-transparent border-b border-transparent px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <LogoMark className="h-9 w-9 rounded-lg drop-shadow-[0_0_12px_rgba(255,255,255,0.4)] transition-transform hover:scale-105" />
            <div>
              <div className="flex items-baseline font-hindi text-2xl font-bold leading-none tracking-[0.05em] text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]">
                <span className="inline-block translate-y-1">शक्ति</span>
              </div>
              <div className="mt-1 font-mono text-[8px] tracking-[0.3em] text-dim uppercase">
                GYM SESSION PLAYER · शक्ति
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden items-center gap-2 sm:flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  engine.buffering
                    ? 'animate-pulse bg-heat'
                    : engine.playing
                      ? 'animate-pulse bg-ember'
                      : 'bg-dim'
                }`}
              />
              <span className="font-mono text-[9px] tracking-[0.26em] text-ash">
                {!ready ? 'LINKING…' : engine.buffering ? 'BUFFERING' : engine.playing ? 'YT ENGINE · LIVE' : 'YT ENGINE · READY'}
              </span>
            </div>
            <a
              href={PLAYLIST_URL}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-2 rounded-[4px] border border-white/15 px-3 py-2 font-mono text-[9px] tracking-[0.22em] text-ash transition-colors hover:border-ember/70 hover:text-ember"
            >
              SOURCE PLAYLIST
              <ExternalIcon className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </header>

        {/* ---------------- main: compact hornokplaylist-style player dock ---------------- */}
        <main className="flex min-h-0 flex-1 flex-col items-center justify-end px-4 pb-8 sm:pb-12">
          <PlayerDock
            title={title}
            author={author}
            videoId={videoId}
            index={engine.index}
            count={engine.tracks.length}
            currentTime={engine.currentTime}
            duration={engine.duration}
            playing={engine.playing}
            buffering={engine.buffering}
            volume={engine.volume}
            muted={engine.muted}
            shuffle={engine.shuffle}
            repeat={engine.repeat}
            playbackRate={engine.playbackRate}
            disabled={!ready}
            tracks={engine.tracks}
            playlistTitle={engine.playlistTitle}
            onPlayTrack={engine.playIndex}
            onToggle={engine.toggle}
            onNext={engine.next}
            onPrev={engine.prev}
            onSeek={engine.seek}
            onVolume={engine.setVolume}
            onPlaybackRateChange={engine.setPlaybackRate}
            onToggleMute={engine.toggleMute}
            onToggleShuffle={engine.toggleShuffle}
            onCycleRepeat={engine.cycleRepeat}
          />
        </main>

        {/* ---------------- footer ---------------- */}
        <footer className="hidden h-9 shrink-0 items-center justify-between border-t border-white/[0.07] px-8 lg:flex">
          <span className="font-mono text-[9px] tracking-[0.2em] text-dim">
            PLAYBACK ENGINE: YOUTUBE IFRAME API · PLAYLIST {PLAYLIST_ID}
          </span>
          <span className="font-mono text-[9px] tracking-[0.2em] text-dim">
            शक्ति — HEAVY WEIGHTS, HEAVIER BEATS · FOOTAGE: PEXELS
          </span>
        </footer>
      </div>

      {!ready && <BootOverlay status={engine.status} error={engine.error} />}
      <Toasts items={toasts} />
    </div>
  );
}

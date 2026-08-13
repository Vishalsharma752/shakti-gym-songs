import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { RepeatMode } from '../hooks/useYouTubeEngine';
import { formatTime } from '../lib/youtube';
import type { Track } from '../lib/youtube';
import { DumbbellPlate } from './DumbbellPlate';
import { Equalizer } from './Equalizer';
import {
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  QueueIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
} from './icons';

interface PlayerDockProps {
  title: string;
  author: string;
  videoId: string | null;
  index: number;
  count: number;
  currentTime: number;
  duration: number;
  playing: boolean;
  buffering: boolean;
  volume?: number;
  muted?: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackRate?: number;
  disabled: boolean;
  tracks?: Track[];
  playlistTitle?: string | null;
  onPlayTrack?: (index: number) => void;
  onToggle: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (t: number) => void;
  onVolume?: (v: number) => void;
  onPlaybackRateChange?: (rate: number) => void;
  onToggleMute?: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/** Enhanced pointer drag + hover position helper */
function useDragAndHover(max: number, onCommit: (v: number) => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const [hoverPct, setHoverPct] = useState<number | null>(null);

  const calc = (clientX: number) => {
    const el = ref.current;
    if (!el || max <= 0) return { val: 0, pct: 0 };
    const r = el.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return { val: pct * max, pct: pct * 100 };
  };


  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (max <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { val } = calc(e.clientX);
    setDrag(val);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const { val, pct } = calc(e.clientX);
    setHoverVal(val);
    setHoverPct(pct);
    if (drag !== null) setDrag(val);
  };

  const onPointerLeave = () => {
    if (drag === null) {
      setHoverVal(null);
      setHoverPct(null);
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag !== null) {
      const { val } = calc(e.clientX);
      onCommit(val);
      setDrag(null);
    }
  };

  return {
    ref,
    drag,
    hoverVal,
    hoverPct,
    handlers: { onPointerDown, onPointerMove, onPointerLeave, onPointerUp },
  };
}

export function PlayerDock(props: PlayerDockProps) {
  const {
    title,
    author,
    videoId,
    index,
    currentTime,
    duration,
    playing,
    buffering,
    shuffle,
    repeat,
    disabled,
    tracks,
    playlistTitle,
    onPlayTrack,
    onToggle,
    onNext,
    onPrev,
    onSeek,
    onToggleShuffle,
    onCycleRepeat,
  } = props;

  const [showQueueList, setShowQueueList] = useState(false);

  useEffect(() => {
    if (!showQueueList) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowQueueList(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showQueueList]);

  const scrub = useDragAndHover(duration, onSeek);
  const currentVal = scrub.drag ?? currentTime;
  const scrubPct = duration > 0 ? (currentVal / duration) * 100 : 0;

  return (
    <div className="relative w-full max-w-sm rounded-full border border-white/30 bg-transparent px-3 py-1.5 transition-all duration-300">

      {/* Floating Playlist Queue Overlay (100% Full Transparent style) */}
      {showQueueList && tracks && tracks.length > 0 && (
        <div className="queue-scroll absolute bottom-[calc(100%+0.5rem)] left-0 right-0 z-40 max-h-60 overflow-y-auto rounded-2xl border border-white/30 bg-transparent p-2 transition-all">
          <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1 px-1">
            <span className="font-mono text-[8.5px] font-bold tracking-widest text-white/80 uppercase">
              {playlistTitle || 'Session Queue'} ({tracks.length})
            </span>
            <button
              type="button"
              onClick={() => setShowQueueList(false)}
              className="font-mono text-[7.5px] text-white/50 hover:text-white transition-colors"
            >
              CLOSE ✕
            </button>
          </div>
          <ol className="flex flex-col gap-0.5">
            {tracks.map((t, idx) => {
              const active = idx === index;
              return (
                <li key={`${t.id}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayTrack?.(idx);
                      setShowQueueList(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[10px] transition-colors ${active
                        ? 'bg-white/25 text-white font-semibold border border-white/30 backdrop-blur-md shadow-[0_0_10px_rgba(255,255,255,0.2)]'
                        : 'text-white/80 hover:bg-white/15 hover:text-white'
                      }`}
                  >
                    <div className="flex items-center gap-1.5 truncate min-w-0 pr-2">
                      <span className={`font-mono text-[8px] w-3 shrink-0 ${active ? 'text-white font-bold' : 'text-white/40'}`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{t.title || `Track ${idx + 1}`}</span>
                    </div>
                    {t.author && (
                      <span className={`font-mono text-[8px] shrink-0 truncate max-w-[95px] ${active ? 'text-white/80' : 'text-white/40'}`}>
                        {t.author}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Player Row */}
      <div className="flex items-center gap-1.5 sm:gap-2">

        {/* Left: Rotating Audio Disc Plate */}
        <div className="relative flex shrink-0 items-center justify-center">
          <DumbbellPlate
            videoId={videoId}
            title={title}
            playing={playing}
            className="!h-15 !w-15 !max-w-none sm:!h-16 sm:!w-16"
          />
        </div>

        {/* Center: Track Details & Interactive Scrubber */}
        <div className="flex min-w-0 flex-1 flex-col justify-center">

          {/* Track Title & Equalizer Badge */}
          <div className="flex items-center gap-1 min-w-0">
            <h2
              key={videoId ?? 'none'}
              title={title}
              className="truncate font-sans font-bold text-[10px] sm:text-[11px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
            >
              {title || <span className="animate-pulse text-white/50">Loading track title…</span>}
            </h2>
            <Equalizer bars={3} playing={playing} className="h-1.5 shrink-0 opacity-80" />
          </div>

          {/* Interactive Scrubber with Timestamp Hover Tooltip */}
          <div className="relative mt-0.5">
            <div className="group/scrub relative">

              {/* Floating Timestamp Tooltip on Hover */}
              {scrub.hoverPct !== null && scrub.hoverVal !== null && duration > 0 && (
                <div
                  className="pointer-events-none absolute -top-4 -translate-x-1/2 rounded bg-black/90 border border-white/40 px-1 py-0.2 font-mono text-[7.5px] font-semibold text-white shadow-md z-20"
                  style={{ left: `${scrub.hoverPct}%` }}
                >
                  {formatTime(scrub.hoverVal)}
                </div>
              )}

              <div
                ref={scrub.ref}
                {...scrub.handlers}
                className={`relative h-3 touch-none select-none flex items-center ${duration > 0 ? 'cursor-pointer' : 'pointer-events-none opacity-50'
                  }`}
              >
                {/* Thin Track Background */}
                <div className="relative w-full h-[4px] sm:h-[5px] overflow-hidden rounded-full bg-white/25 transition-all duration-200 group-hover/scrub:h-[6px]">
                  {/* Active Progress Fill */}
                  <div
                    className={`h-full ${buffering
                        ? 'stripes-amber'
                        : 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]'
                      } transition-[width] duration-150 ease-linear`}
                    style={{ width: `${scrubPct}%` }}
                  />
                </div>

                {/* Scrubber Handle Knob */}
                <div
                  className="absolute h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.6)] opacity-0 transition-all duration-200 group-hover/scrub:opacity-100 group-hover/scrub:scale-125"
                  style={{ left: `${scrubPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Time Display Below Scrubber */}
          <div className="-mt-0.5 flex justify-between font-mono text-[7.5px] font-medium tracking-wider text-white/50">
            <span>{formatTime(currentVal)}</span>
            <span>{duration > 0 ? formatTime(duration) : '--:--'}</span>
          </div>

        </div>

        {/* Right: Media Control Buttons */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">

          {/* Shuffle Button */}
          <button
            type="button"
            onClick={onToggleShuffle}
            disabled={disabled}
            title="Shuffle queue"
            aria-label="Shuffle queue"
            aria-pressed={shuffle}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${shuffle
                ? 'bg-white/25 text-white shadow-[0_0_6px_rgba(255,255,255,0.3)]'
                : 'text-white/70 hover:bg-white/15 hover:text-white'
              }`}
          >
            <ShuffleIcon className="h-3 w-3" />
          </button>

          {/* Prev Track */}
          <button
            type="button"
            onClick={onPrev}
            disabled={disabled}
            title="Previous (P)"
            aria-label="Previous track"
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/80 transition-all hover:bg-white/15 hover:text-white active:scale-90 disabled:opacity-40"
          >
            <PrevIcon className="h-3 w-3" />
          </button>

          {/* Main Play / Pause Button */}
          <button
            type="button"
            onClick={onToggle}
            disabled={disabled}
            title="Play / Pause (Space)"
            aria-label={playing ? 'Pause' : 'Play'}
            className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white text-black shadow-[0_2px_10px_rgba(0,0,0,0.4)] transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
          >
            {playing ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5 translate-x-[0.5px]" />}
          </button>

          {/* Next Track */}
          <button
            type="button"
            onClick={onNext}
            disabled={disabled}
            title="Next (N)"
            aria-label="Next track"
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/80 transition-all hover:bg-white/15 hover:text-white active:scale-90 disabled:opacity-40"
          >
            <NextIcon className="h-3 w-3" />
          </button>

          {/* Repeat Mode Button */}
          <button
            type="button"
            onClick={onCycleRepeat}
            disabled={disabled}
            title={`Repeat: ${repeat}`}
            aria-label="Repeat mode"
            aria-pressed={repeat !== 'off'}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${repeat !== 'off'
                ? 'bg-white/25 text-white shadow-[0_0_6px_rgba(255,255,255,0.3)]'
                : 'text-white/70 hover:bg-white/15 hover:text-white'
              }`}
          >
            {repeat === 'one' ? <RepeatOneIcon className="h-3 w-3" /> : <RepeatIcon className="h-3 w-3" />}
          </button>

          {/* Playlist Queue Toggle Button (Hornokplaylist style) */}
          {tracks && tracks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowQueueList((v) => !v)}
              disabled={disabled}
              title="Playlist Queue"
              aria-label="Playlist Queue"
              aria-expanded={showQueueList}
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${showQueueList
                  ? 'bg-white/30 text-white border border-white/40 backdrop-blur-md shadow-[0_0_10px_rgba(255,255,255,0.4)]'
                  : 'text-white/70 hover:bg-white/15 hover:text-white'
                }`}
            >
              <QueueIcon className="h-3 w-3" />
            </button>
          )}

        </div>

      </div>
    </div>
  );
}


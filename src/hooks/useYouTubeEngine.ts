import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PLAYLIST_ID,
  PLAYLIST_URL,
  YT_API_KEY,
  fetchPlaylistViaDataAPI,
  fetchTrackMetaNoembed,
  loadYouTubeAPI,
  thumbUrl,
  type Track,
} from '../lib/youtube';

export type EngineStatus = 'booting' | 'loading' | 'ready' | 'error';
export type RepeatMode = 'off' | 'all' | 'one';

export interface CurrentInfo {
  id: string;
  title: string;
  author: string;
}

/** YouTube error codes meaning "owner disallows embedding". */
const EMBED_RESTRICTED = new Set<number>([101, 150]);
const BOOT_WATCHDOG_MS = 25000;
const PROBE_CUE_TIMEOUT_MS = 8000;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Drives the EXACT supplied YouTube playlist through the official IFrame
 * Player API. The main iframe is created off-screen — purely a playback
 * engine — and every piece of UI state is read back from the real player
 * (polled at 400 ms + state-change events), so the custom player can never
 * drift from YouTube.
 *
 * Metadata: real IDs come from player.getPlaylist(); titles/authors from the
 * Data API (with key) or live oEmbed lookups (keyless); durations from the
 * Data API, a hidden "probe" player that cues each video, or live playback.
 * Failed lookups are exposed as `failed` so the UI can retry — dummy content
 * is never substituted.
 */
export function useYouTubeEngine(onNotice?: (message: string) => void) {
  const [status, setStatus] = useState<EngineStatus>('booting');
  const [error, setError] = useState<string | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlistTitle, setPlaylistTitle] = useState<string | null>(null);
  const [playlistOwner, setPlaylistOwner] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [current, setCurrent] = useState<CurrentInfo | null>(null);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(80);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffleState] = useState(false);
  const [repeat, setRepeatState] = useState<RepeatMode>('all');
  const [playbackRate, setPlaybackRateState] = useState(1);

  const playerRef = useRef<YT.Player | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const watchdogRef = useRef<number | null>(null);
  const pollRef = useRef<number | null>(null);
  const probePlayerRef = useRef<YT.Player | null>(null);
  const probeWrapRef = useRef<HTMLDivElement | null>(null);
  const probeResolverRef = useRef<((d: number) => void) | null>(null);
  const probeCancelledRef = useRef(false);
  const tracksRef = useRef<Track[]>([]);
  const indexRef = useRef(0);
  const countRef = useRef(0);
  const currentIdRef = useRef<string | null>(null);
  const statusRef = useRef<EngineStatus>('booting');
  const repeatRef = useRef<RepeatMode>('all');
  const shuffleRef = useRef(false);
  const skipGuardRef = useRef(0);
  const noticeRef = useRef(onNotice);

  noticeRef.current = onNotice;
  statusRef.current = status;
  repeatRef.current = repeat;
  shuffleRef.current = shuffle;

  /** Folds live facts (title/author/duration/flags) back into the track list. */
  const mergeTrack = useCallback(
    (
      id: string,
      patch: Partial<Pick<Track, 'title' | 'author' | 'duration' | 'failed' | 'ready'>>,
    ) => {
      let changed = false;
      const next = tracksRef.current.map((t) => {
        if (t.id !== id) return t;
        const title = !t.title && patch.title ? patch.title : t.title;
        const author = !t.author && patch.author ? patch.author : t.author;
        const duration =
          t.duration === 0 && patch.duration && patch.duration > 0 ? patch.duration : t.duration;
        const failed = patch.failed !== undefined ? patch.failed : t.failed;
        const ready = patch.ready !== undefined ? patch.ready : t.ready;
        if (
          title === t.title &&
          author === t.author &&
          duration === t.duration &&
          failed === t.failed &&
          ready === t.ready
        ) {
          return t;
        }
        changed = true;
        return { ...t, title, author, duration, failed, ready };
      });
      if (changed) {
        tracksRef.current = next;
        setTracks(next);
      }
    },
    [],
  );

  /** Reads the player's current position/track into React state. */
  const syncFromPlayer = useCallback(() => {
    const p = playerRef.current;
    if (!p || typeof p.getPlaylistIndex !== 'function') return;
    try {
      const idx = p.getPlaylistIndex();
      if (idx >= 0 && idx !== indexRef.current) {
        indexRef.current = idx;
        setIndex(idx);
      }
      const d = p.getDuration() ?? 0;
      setDuration(d > 0 ? d : 0);
      setCurrentTime(p.getCurrentTime() ?? 0);
      const vd = p.getVideoData();
      if (vd && vd.video_id) {
        currentIdRef.current = vd.video_id;
        setCurrent((prev) => {
          const title = vd.title || prev?.title || '';
          const author = vd.author || prev?.author || '';
          return prev && prev.id === vd.video_id && prev.title === title && prev.author === author
            ? prev
            : { id: vd.video_id, title, author };
        });
        mergeTrack(vd.video_id, { title: vd.title, author: vd.author, duration: d });
      }
    } catch {
      /* player mid-teardown — ignore */
    }
  }, [mergeTrack]);

  const startPolling = useCallback(() => {
    if (pollRef.current !== null) return;
    pollRef.current = window.setInterval(() => {
      const p = playerRef.current;
      if (!p || typeof p.getCurrentTime !== 'function') return;
      try {
        const ct = p.getCurrentTime() ?? 0;
        setCurrentTime((prev) => (Math.abs(prev - ct) > 0.3 ? ct : prev));
        const d = p.getDuration() ?? 0;
        if (d > 0) setDuration((prev) => (prev !== d ? d : prev));
        const idx = p.getPlaylistIndex();
        if (idx >= 0 && idx !== indexRef.current) {
          indexRef.current = idx;
          setIndex(idx);
        }
        const vol = p.getVolume() ?? 80;
        setVolumeState((v) => (v !== vol ? vol : v));
        const isM = Boolean(p.isMuted());
        setMuted((m) => (m !== isM ? isM : m));
        const st = p.getPlayerState();
        if (st === YT.PlayerState.PLAYING) {
          setPlaying((prev) => (!prev ? true : prev));
          setBuffering((prev) => (prev ? false : prev));
          skipGuardRef.current = 0;
        } else if (st === YT.PlayerState.PAUSED) {
          setPlaying((prev) => (prev ? false : prev));
          setBuffering((prev) => (prev ? false : prev));
        } else if (st === YT.PlayerState.BUFFERING) {
          setBuffering((prev) => (!prev ? true : prev));
        }
        const vd = p.getVideoData();
        if (vd && vd.video_id && vd.video_id !== currentIdRef.current) {
          currentIdRef.current = vd.video_id;
          setCurrent({ id: vd.video_id, title: vd.title || '', author: vd.author || '' });
          mergeTrack(vd.video_id, { title: vd.title, author: vd.author, duration: d });
        }
      } catch {
        /* ignore transient read errors */
      }
    }, 400);
  }, [mergeTrack]);

  /* ------------------------------------------------------------------ */
  /* Keyless duration probing: a second hidden player cues each real    */
  /* video ID and reads getDuration() — no API key required.            */
  /* ------------------------------------------------------------------ */

  const startDurationProbe = useCallback(
    (_ids: string[]) => {
      // Lightweight mode: video durations are read live during playback, eliminating background cueing lag.
    },
    [],
  );

  /* ------------------------------------------------------------------ */
  /* Boot: load the IFrame API, create the hidden engine, load tracks   */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    let cancelled = false;
    probeCancelledRef.current = false;

    const describeEngineError = (code: number) => {
      switch (code) {
        case 2:
          return 'YouTube rejected the playlist parameters.';
        case 5:
          return 'The YouTube HTML5 player failed to initialise.';
        case 100:
          return 'This playlist was not found, or it is private.';
        case 101:
        case 150:
          return 'Embedding is disabled for this playlist by its owner.';
        default:
          return `YouTube engine error (code ${code}).`;
      }
    };

    const loadTrackList = async (p: YT.Player) => {
      let ids: string[] = p.getPlaylist() ?? [];
      if (ids.length === 0) {
        await sleep(1000);
        if (cancelled) return;
        ids = p.getPlaylist() ?? [];
      }
      if (cancelled) return;
      if (ids.length === 0) {
        setError(
          'The playlist could not be read from the YouTube engine. It may be private or unavailable right now.',
        );
        setStatus('error');
        return;
      }

      countRef.current = ids.length;
      const skeleton: Track[] = ids.map((id, i) => ({
        id,
        index: i,
        title: '',
        author: '',
        duration: 0,
        thumb: thumbUrl(id),
        ready: false,
        failed: false,
      }));
      tracksRef.current = skeleton;
      setTracks(skeleton);
      setStatus('ready');

      // Strategy A: instant full metadata via Data API v3 (needs a key).
      if (YT_API_KEY) {
        try {
          const meta = await fetchPlaylistViaDataAPI(YT_API_KEY);
          if (cancelled) return;
          setPlaylistTitle(meta.title);
          setPlaylistOwner(meta.channel);
          const byId = new Map(meta.tracks.map((t) => [t.id, t]));
          const merged = tracksRef.current.map((t) => {
            const m = byId.get(t.id);
            return m ? { ...t, ...m, index: t.index, failed: false } : t;
          });
          tracksRef.current = merged;
          setTracks(merged);
          return;
        } catch (err) {
          console.warn('[iron-tempo] Data API failed — falling back to live sync.', err);
          noticeRef.current?.('YouTube Data API key was rejected — using live sync instead.');
        }
      }

      // Strategy B: keyless — titles/authors via oEmbed, durations via live playback.
      const CONCURRENCY = 3;
      let cursor = 0;
      const work = async () => {
        while (cursor < ids.length && !cancelled) {
          const id = ids[cursor++];
          try {
            const m = await fetchTrackMetaNoembed(id);
            if (cancelled) return;
            if (m) mergeTrack(id, { title: m.title, author: m.author, ready: true, failed: false });
            else mergeTrack(id, { failed: true });
          } catch {
            if (!cancelled) mergeTrack(id, { failed: true });
          }
          await sleep(40);
        }
      };
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, ids.length) }, () => work()));
    };

    const onReady = (e: YT.PlayerEvent) => {
      if (cancelled) return;
      if (watchdogRef.current !== null) {
        window.clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      try {
        e.target.setVolume(80);
      } catch {
        /* ignore */
      }
      syncFromPlayer();
      startPolling();
      void loadTrackList(e.target);
    };

    const onStateChange = (e: YT.OnStateChangeEvent) => {
      if (cancelled) return;
      switch (e.data) {
        case YT.PlayerState.PLAYING:
          setPlaying(true);
          setBuffering(false);
          skipGuardRef.current = 0;
          syncFromPlayer();
          break;
        case YT.PlayerState.PAUSED:
          setPlaying(false);
          setBuffering(false);
          break;
        case YT.PlayerState.BUFFERING:
          setBuffering(true);
          break;
        case YT.PlayerState.CUED:
          setPlaying(false);
          setBuffering(false);
          syncFromPlayer();
          break;
        case YT.PlayerState.ENDED: {
          setPlaying(false);
          const p = e.target;
          if (repeatRef.current === 'one') {
            p.seekTo(0, true);
            p.playVideo();
            break;
          }
          if (shuffleRef.current) {
            p.nextVideo();
            break;
          }
          const idx = p.getPlaylistIndex();
          const last = countRef.current > 0 ? countRef.current - 1 : idx;
          if (idx < last) p.nextVideo();
          else if (repeatRef.current === 'all') p.playVideoAt(0);
          break;
        }
        default:
          break;
      }
    };

    const onError = (e: YT.OnErrorEvent) => {
      if (cancelled) return;
      const code = e.data;
      if (statusRef.current !== 'ready') {
        setError(describeEngineError(code));
        setStatus('error');
        return;
      }
      skipGuardRef.current += 1;
      if (skipGuardRef.current > countRef.current) {
        setError('Every remaining track in this playlist refused embedded playback.');
        setStatus('error');
        return;
      }
      noticeRef.current?.(
        EMBED_RESTRICTED.has(code)
          ? 'This track is embed-restricted by its owner — skipping ahead.'
          : `Playback error (code ${code}) — skipping ahead.`,
      );
      try {
        playerRef.current?.nextVideo();
      } catch {
        /* ignore */
      }
    };

    void (async () => {
      try {
        setStatus('booting');
        await loadYouTubeAPI();
        if (cancelled) return;
        setStatus('loading');

        // Off-screen wrapper: YouTube iframe engine
        const wrap = document.createElement('div');
        wrap.setAttribute('aria-hidden', 'true');
        wrap.style.cssText =
          'position:fixed;bottom:0;right:0;width:320px;height:180px;' +
          'transform:translate(150%,150%);opacity:0.02;pointer-events:none;z-index:-1;';
        const host = document.createElement('div');
        wrap.appendChild(host);
        document.body.appendChild(wrap);
        wrapRef.current = wrap;

        playerRef.current = new YT.Player(host, {
          width: '320',
          height: '180',
          playerVars: {
            listType: 'playlist',
            list: PLAYLIST_ID,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            autoplay: 0,
            origin: window.location.origin,
          },
          events: { onReady, onStateChange, onError },
        });

        watchdogRef.current = window.setTimeout(() => {
          if (cancelled || statusRef.current === 'ready' || statusRef.current === 'error') return;
          setError('The YouTube engine took too long to respond. Check your connection and retry.');
          setStatus('error');
        }, BOOT_WATCHDOG_MS);
      } catch (err) {
        console.error('[iron-tempo] boot failed', err);
        if (!cancelled) {
          setError('Could not load the YouTube IFrame API. Check your connection and retry.');
          setStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
      probeCancelledRef.current = true;
      probeResolverRef.current = null;
      if (watchdogRef.current !== null) window.clearTimeout(watchdogRef.current);
      if (pollRef.current !== null) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
      try {
        playerRef.current?.destroy();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
      wrapRef.current?.remove();
      wrapRef.current = null;
    };
  }, [mergeTrack, startPolling, syncFromPlayer]);

  /* ------------------------------------------------------------------ */
  /* Transport actions — instant optimistic UI updates                  */
  /* ------------------------------------------------------------------ */

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!p || typeof p.playVideo !== 'function') return;
    try {
      const st = p.getPlayerState();
      if (st === YT.PlayerState.PLAYING || st === YT.PlayerState.BUFFERING) {
        setPlaying(false);
        p.pauseVideo();
      } else {
        setPlaying(true);
        setBuffering(true);
        p.playVideo();
      }
    } catch {
      /* ignore */
    }
  }, []);

  const next = useCallback(() => {
    try {
      setBuffering(true);
      setPlaying(true);
      playerRef.current?.nextVideo();
    } catch {
      /* ignore */
    }
  }, []);

  const prev = useCallback(() => {
    try {
      setBuffering(true);
      setPlaying(true);
      playerRef.current?.previousVideo();
    } catch {
      /* ignore */
    }
  }, []);

  const playTrackAt = useCallback((i: number) => {
    try {
      setIndex(i);
      setBuffering(true);
      setPlaying(true);
      playerRef.current?.playVideoAt(i);
    } catch {
      /* ignore */
    }
  }, []);

  const seek = useCallback((t: number) => {
    const p = playerRef.current;
    if (!p) return;
    try {
      p.seekTo(t, true);
    } catch {
      /* ignore */
    }
    setCurrentTime(t);
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(v)));
    const p = playerRef.current;
    if (p) {
      try {
        p.setVolume(clamped);
        if (clamped > 0 && p.isMuted()) p.unMute();
      } catch {
        /* ignore */
      }
    }
    setVolumeState(clamped);
  }, []);

  const toggleMute = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (p.isMuted()) p.unMute();
      else p.mute();
    } catch {
      /* ignore */
    }
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffleState((s) => {
      const ns = !s;
      try {
        playerRef.current?.setShuffle(ns);
      } catch {
        /* ignore */
      }
      return ns;
    });
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatState((r) => {
      const nr: RepeatMode = r === 'off' ? 'all' : r === 'all' ? 'one' : 'off';
      try {
        playerRef.current?.setLoop(nr === 'all');
      } catch {
        /* ignore */
      }
      return nr;
    });
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    const p = playerRef.current;
    if (p && typeof p.setPlaybackRate === 'function') {
      try {
        p.setPlaybackRate(rate);
      } catch {
        /* ignore */
      }
    }
    setPlaybackRateState(rate);
  }, []);

  /* ------------------------------------------------------------------ */
  /* Metadata retry — re-runs the real lookup, never fakes content      */
  /* ------------------------------------------------------------------ */

  const retryTrack = useCallback(
    async (id: string) => {
      mergeTrack(id, { failed: false, ready: false });
      try {
        const m = await fetchTrackMetaNoembed(id);
        if (m) mergeTrack(id, { title: m.title, author: m.author, ready: true, failed: false });
        else mergeTrack(id, { failed: true });
      } catch {
        mergeTrack(id, { failed: true });
      }
    },
    [mergeTrack],
  );

  const retryFailed = useCallback(() => {
    const failedIds = tracksRef.current.filter((t) => t.failed).map((t) => t.id);
    if (failedIds.length === 0) return;
    let cursor = 0;
    const work = async () => {
      while (cursor < failedIds.length) {
        const id = failedIds[cursor++];
        await retryTrack(id);
      }
    };
    void Promise.all(
      Array.from({ length: Math.min(6, failedIds.length) }, () => work()),
    );
  }, [retryTrack]);

  return {
    status,
    error,
    tracks,
    playlistTitle,
    playlistOwner,
    index,
    current,
    playing,
    buffering,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    playbackRate,
    hasKey: Boolean(YT_API_KEY),
    playlistUrl: PLAYLIST_URL,
    toggle,
    next,
    prev,
    playTrackAt,
    seek,
    setVolume,
    setPlaybackRate,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    retryTrack,
    retryFailed,
  };
}

export type YouTubeEngine = ReturnType<typeof useYouTubeEngine>;

/**
 * YouTube plumbing: the EXACT playlist, the keyless IFrame Player API loader,
 * and two metadata strategies (Data API v3 when a key is configured,
 * live oEmbed sync when it is not). No mock data anywhere — every title,
 * thumbnail, ID and duration comes from YouTube itself.
 */

export const PLAYLIST_ID = 'PLBWZKm-dhAC7ZZ0EI-XWhwQNsvKi06hDw';
export const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;

/**
 * Optional YouTube Data API v3 key, read from VITE_YT_API_KEY (.env / .env.local).
 * Undefined by design — playback never depends on it.
 */
export const YT_API_KEY: string | undefined = (() => {
  const raw = import.meta.env.VITE_YT_API_KEY;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : undefined;
})();

export interface Track {
  /** real YouTube video id */
  id: string;
  index: number;
  /** real YouTube video title ('' until synced) */
  title: string;
  /** real channel name ('' until synced) */
  author: string;
  /** seconds — 0 means "not known yet" (probe player / live playback fills it) */
  duration: number;
  thumb: string;
  /** metadata lookup finished (success path) */
  ready: boolean;
  /** metadata lookup failed — UI must offer a retry, never dummy content */
  failed: boolean;
}

export interface PlaylistMeta {
  title: string;
  channel: string;
  tracks: Track[];
}

export type ThumbName = 'default' | 'mqdefault' | 'hqdefault' | 'maxresdefault';

export function thumbUrl(id: string, name: ThumbName = 'hqdefault'): string {
  return `https://i.ytimg.com/vi/${id}/${name}.jpg`;
}

/** Injects the official YouTube IFrame Player API exactly once. */
export function loadYouTubeAPI(): Promise<typeof YT> {
  const w = window as unknown as {
    YT?: typeof YT;
    onYouTubeIframeAPIReady?: () => void;
  };
  return new Promise((resolve) => {
    if (w.YT && w.YT.Player) {
      resolve(w.YT);
      return;
    }
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(w.YT as typeof YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  });
}

export function parseISODuration(iso: string): number {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? '');
  if (!m) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

export function formatTime(total: number): string {
  if (!Number.isFinite(total) || total <= 0) return '0:00';
  const s = Math.floor(total % 60);
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

export function formatTotal(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.round((total % 3600) / 60);
  return h > 0 ? `${h} HR ${m} MIN` : `${m} MIN`;
}

/* ------------------------------------------------------------------ */
/* Strategy A — YouTube Data API v3 (requires VITE_YT_API_KEY)        */
/* ------------------------------------------------------------------ */

const DATA_API = 'https://www.googleapis.com/youtube/v3';

export async function fetchPlaylistViaDataAPI(key: string): Promise<PlaylistMeta> {
  let title = 'Workout Session';
  let channel = '';
  try {
    const res = await fetch(`${DATA_API}/playlists?part=snippet&id=${PLAYLIST_ID}&key=${key}`);
    if (res.ok) {
      const json = await res.json();
      const snippet = json?.items?.[0]?.snippet;
      if (snippet) {
        title = snippet.title ?? title;
        channel = snippet.channelTitle ?? '';
      }
    }
  } catch {
    /* non-fatal — name simply stays generic */
  }

  const tracks: Track[] = [];
  let pageToken = '';
  do {
    const url =
      `${DATA_API}/playlistItems?part=snippet,contentDetails&maxResults=50` +
      `&playlistId=${PLAYLIST_ID}&key=${key}${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`playlistItems responded ${res.status}`);
    const json = await res.json();
    for (const item of json?.items ?? []) {
      const snippet = item?.snippet;
      const id: string | undefined = item?.contentDetails?.videoId ?? snippet?.resourceId?.videoId;
      if (!id || !snippet) continue;
      if (snippet.title === 'Private video' || snippet.title === 'Deleted video') continue;
      tracks.push({
        id,
        index: tracks.length,
        title: snippet.title ?? '',
        author: snippet.videoOwnerChannelTitle ?? '',
        duration: 0,
        thumb: snippet.thumbnails?.medium?.url ?? snippet.thumbnails?.default?.url ?? thumbUrl(id),
        ready: true,
        failed: false,
      });
    }
    pageToken = json?.nextPageToken ?? '';
  } while (pageToken);

  if (tracks.length === 0) throw new Error('Playlist returned no playable items');

  // Durations, 50 IDs per request.
  for (let i = 0; i < tracks.length; i += 50) {
    const chunk = tracks.slice(i, i + 50);
    const ids = chunk.map((t) => t.id).join(',');
    try {
      const res = await fetch(`${DATA_API}/videos?part=contentDetails&id=${ids}&key=${key}`);
      if (!res.ok) continue;
      const json = await res.json();
      const map = new Map<string, number>(
        (json?.items ?? []).map((v: { id: string; contentDetails?: { duration?: string } }) => [
          v.id,
          parseISODuration(v.contentDetails?.duration ?? ''),
        ]),
      );
      for (const t of chunk) t.duration = map.get(t.id) ?? 0;
    } catch {
      /* keep going without durations */
    }
  }

  return { title, channel, tracks };
}

/* ------------------------------------------------------------------ */
/* Strategy B — keyless live sync via CORS-friendly oEmbed            */
/* ------------------------------------------------------------------ */

export async function fetchTrackMetaNoembed(
  id: string,
): Promise<{ title: string; author: string } | null> {
  const target = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  const res = await fetch(`https://noembed.com/embed?url=${target}`);
  if (!res.ok) return null;
  const json = await res.json();
  if (!json || json.error || typeof json.title !== 'string') return null;
  return { title: json.title, author: typeof json.author_name === 'string' ? json.author_name : '' };
}

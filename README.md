# IRON TEMPO — Gym Session Player

A fullscreen workout music player. Real gym footage runs as the visual
backdrop while **the exact supplied YouTube playlist** provides the audio
through the official YouTube IFrame Player API, hidden behind a custom
player UI.

- Playlist: `PLBWZKm-dhAC7ZZ0EI-XWhwQNsvKi06hDw`
- Engine: YouTube IFrame Player API (`listType: 'playlist'`) — **no API key required for playback**
- The YouTube iframe is never shown as a video; it is the invisible playback engine.

## Run it

```bash
npm install
npm run dev     # or: npm run build && npm run preview
```

The player works immediately with the supplied playlist — no configuration needed.

## Optional: YouTube Data API key

For **instant full metadata** (playlist name, every track's title, channel and
duration at load time), add a YouTube Data API v3 key:

1. Create a key at <https://console.cloud.google.com/apis/credentials>
   (enable **YouTube Data API v3** for the project).
2. Copy `.env.example` → `.env.local` and set:

   ```
   VITE_YT_API_KEY=***
   ```

3. Restart the dev server / rebuild.

**Without a key**, the app falls back to live sync — still 100% real data:

- real video IDs from `player.getPlaylist()`
- titles/channels via CORS-friendly oEmbed lookups (per-track RETRY on failure)
- durations from a hidden "probe" player that cues each video and reads
  `getDuration()`, plus live playback as tracks run
- real YouTube thumbnails (`maxresdefault → hqdefault → mqdefault` chain —
  the last two exist for every video, so artwork can never break)

Anything still unknown shows a loading state and resolves from YouTube itself —
mock data is never substituted.

## How sync works

The hidden `YT.Player` is the single source of truth. A 400 ms poll plus
`onStateChange` events keep the custom UI locked to: current track,
play/pause, buffering, current time, duration, volume, mute, playlist index,
shuffle (`setShuffle`) and repeat (`setLoop` + manual one-track repeat).
`playVideoAt(i)`, `nextVideo()` and `previousVideo()` drive track selection,
so clicks in the custom queue play the exact YouTube videos.

## Key files

| File | Purpose |
| --- | --- |
| `src/lib/youtube.ts` | Playlist ID, IFrame API loader, Data API + oEmbed metadata |
| `src/hooks/useYouTubeEngine.ts` | Player lifecycle + two-way UI sync |
| `src/lib/media.ts` | Gym background footage URLs |
| `.env.example` | Where the optional API key goes |

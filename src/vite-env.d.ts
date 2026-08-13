/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * OPTIONAL — YouTube Data API v3 key.
   *
   * When set, the full playlist (titles, channels, durations, playlist name)
   * is fetched instantly on load via the Data API.
   *
   * When absent, the app still works out of the box: playback runs through
   * the keyless IFrame Player API and track metadata streams in live from
   * the player plus CORS-friendly oEmbed lookups.
   */
  readonly VITE_YT_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

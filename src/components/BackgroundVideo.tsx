import { useState } from 'react';
import { GYM_FALLBACK_IMAGE, GYM_POSTER_URL, GYM_VIDEO_URL } from '../lib/media';

/**
 * Fullscreen gym footage behind the player, layered with charcoal washes,
 * a warm ember glow that breathes with playback, and a film-grain pass.
 */
export function BackgroundVideo({ playing }: { playing: boolean }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-coal-950 transform-gpu" aria-hidden="true">
      {failed ? (
        <img
          src={GYM_FALLBACK_IMAGE}
          alt=""
          decoding="async"
          className="kenburns h-full w-full object-cover object-center opacity-95 transition-opacity duration-700 transform-gpu"
        />
      ) : (
        <video
          className="kenburns h-full w-full object-cover object-center opacity-85 transition-opacity duration-700 sm:opacity-90 transform-gpu"
          src={GYM_VIDEO_URL}
          poster={GYM_POSTER_URL}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onError={() => setFailed(true)}
        />
      )}

      {/* Lightweight subtle gradient scrim for legibility while keeping footage high visibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-coal-950/40 via-transparent to-coal-950/60" />
      <div className="pointer-events-none absolute inset-0 bg-radial-vignette opacity-40" />

      {/* Dynamic ambient aesthetic lights — hardware accelerated GPU layer */}
      <div
        className={`pointer-events-none absolute -bottom-36 -left-36 h-[40rem] w-[40rem] rounded-full bg-indigo-600/20 blur-[64px] transition-opacity duration-[1400ms] transform-gpu ${
          playing ? 'opacity-70' : 'opacity-30'
        }`}
      />
      <div
        className={`pointer-events-none absolute -top-24 right-1/4 h-[36rem] w-[36rem] rounded-full bg-cyan-500/15 blur-[72px] transition-opacity duration-[1400ms] transform-gpu ${
          playing ? 'opacity-60' : 'opacity-20'
        }`}
      />
      <div
        className={`pointer-events-none absolute top-1/3 -right-28 h-[32rem] w-[32rem] rounded-full bg-purple-600/20 blur-[64px] transition-opacity duration-[1400ms] transform-gpu ${
          playing ? 'opacity-65' : 'opacity-25'
        }`}
      />

      <div className="grain pointer-events-none absolute inset-0 opacity-25" />
    </div>
  );
}



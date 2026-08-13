import { memo, useEffect, useState } from 'react';

/**
 * Real YouTube thumbnail for a video ID with a resilient fallback chain.
 * - artwork: maxresdefault → hqdefault → mqdefault
 * - list:    mqdefault → hqdefault → default
 * `mqdefault`/`hqdefault`/`default` exist for every YouTube video, so the
 * image can never end up broken or blank — worst case it settles on the
 * guaranteed variant. A shimmer shows until pixels arrive.
 */

const CHAINS: Record<'artwork' | 'list', string[]> = {
  artwork: ['hqdefault', 'mqdefault', 'maxresdefault', 'default'],
  list: ['hqdefault', 'mqdefault', 'default'],
};

interface YTThumbProps {
  id: string;
  variant: 'artwork' | 'list';
  className?: string;
  imgClassName?: string;
  alt?: string;
}

export const YTThumb = memo(function YTThumb({ id, variant, className = '', imgClassName = '', alt = '' }: YTThumbProps) {
  const chain = CHAINS[variant];
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setStep(0);
    setLoaded(false);
  }, [id, variant]);

  const src = `https://i.ytimg.com/vi/${id}/${chain[Math.min(step, chain.length - 1)]}.jpg`;

  return (
    <span className={`relative block h-full w-full overflow-hidden bg-coal-800 ${className}`}>
      {!loaded && <span className="absolute inset-0 animate-pulse bg-white/10" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setStep((s) => (s < chain.length - 1 ? s + 1 : s))}
        className={`h-full w-full object-cover object-center transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-90'
        } ${imgClassName}`}
      />
    </span>
  );
});

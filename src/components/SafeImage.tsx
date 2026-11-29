import { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { getImageCandidateUrls } from '../lib/imageUrl';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'eager',
}: SafeImageProps) {
  const candidates = useMemo(() => getImageCandidateUrls(src), [src]);
  const [attemptIndex, setAttemptIndex] = useState(0);

  useEffect(() => {
    setAttemptIndex(0);
  }, [src]);

  const activeSrc = candidates[attemptIndex];

  if (!activeSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-200 via-stone-100 to-stone-200 dark:from-stone-900 dark:via-stone-800 dark:to-stone-900 text-stone-500 dark:text-stone-400 p-6 text-center"
      >
        <Sparkles className="w-6 h-6 mb-2 opacity-60" />
        <span className="font-display text-lg font-medium text-[#171614] dark:text-[#F2EFE9] line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setAttemptIndex((prev) => prev + 1)}
      className={className}
    />
  );
}

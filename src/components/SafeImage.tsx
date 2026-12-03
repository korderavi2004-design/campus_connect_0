import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  variant?: 'avatar' | 'property';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'CC',
  variant = 'avatar',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (variant === 'avatar') {
      const initials = fallbackLabel
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'CC';

      return (
        <div
          role="img"
          aria-label={alt}
          className={`flex items-center justify-center bg-light-primary text-light-on-primary font-label font-semibold select-none ${className}`}
        >
          <span>{initials}</span>
        </div>
      );
    }

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-light-surface-container-low to-light-surface-variant text-light-primary ${className}`}
      >
        <span className="material-symbols-outlined text-4xl" aria-hidden="true">
          apartment
        </span>
        <span className="font-label text-label-md text-light-on-surface-variant px-4 text-center">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

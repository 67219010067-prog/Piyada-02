import { useState } from 'react';
import { Layers } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-gradient-to-br from-[#EFF6FF] via-[#E0F2FE] to-[#DBEAFE] flex flex-col items-center justify-center p-6 text-center"
      >
        <div className="w-12 h-12 rounded-xl bg-white/90 border border-sky-200 flex items-center justify-center text-[#0284C7] mb-3">
          <Layers className="w-6 h-6" />
        </div>
        <p className="font-display text-sm font-medium text-[#0C4A6E] max-w-[220px] leading-snug">
          {fallbackTitle || alt}
        </p>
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

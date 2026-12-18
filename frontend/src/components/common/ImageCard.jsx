import { useEffect, useState } from 'react';
import { getOptimizedImageUrl } from '../../utils/imagekit';

export default function ImageCard({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = '',
  eager = false,
  fetchPriority,
  optimizeWidth = 800,
  children,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolvedSrc = getOptimizedImageUrl(src, { width: optimizeWidth });

  return (
    <div
      className={`relative overflow-hidden bg-[#EAE2D5] ${className}`}
    >
      {!failed && resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={fetchPriority}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out ${imgClassName}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 text-center bg-gradient-to-br from-[#F8F5EF] to-[#EAE2D5]">
          <span className="font-serif text-base sm:text-lg text-[#171717] line-clamp-2">
            {fallbackTitle || alt}
          </span>
          <span className="mt-1 text-[11px] text-[#77716A]">Utsava</span>
        </div>
      )}
      {children}
    </div>
  );
}

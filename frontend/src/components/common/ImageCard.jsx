import { useState } from 'react';

export default function ImageCard({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = '',
  eager = false,
  children,
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-[#E9E2D8] ${className}`}
    >
      {!failed && src ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out ${imgClassName}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EDE6DA] to-[#DFD5C5]">
          <span className="font-serif text-lg text-[#171717]">
            {fallbackTitle || alt}
          </span>
          <span className="mt-1 text-xs text-[#77716A]">Utsava Indore</span>
        </div>
      )}
      {children}
    </div>
  );
}

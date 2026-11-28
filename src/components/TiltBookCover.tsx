import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface TiltBookCoverProps {
  title: string;
  authorName: string;
  genre?: string;
  coverImage?: string;
  spineColor?: string;
  accentColor?: string;
}

export const TiltBookCover: React.FC<TiltBookCoverProps> = ({
  title,
  authorName,
  genre = 'Книга',
  coverImage,
  spineColor = '#3D3B46',
  accentColor = '#E3E4F5',
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const ry = (px - 0.5) * 14;
    const rx = (0.5 - py) * 10;

    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${
          tilt.active ? 1.02 : 1
        })`,
        backgroundColor: spineColor,
      }}
      className="relative aspect-[3/4.3] w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] p-4 flex flex-col justify-between shadow-sm transition-transform duration-200 ease-out will-change-transform select-none"
    >
      {coverImage && (
        <>
          <img
            src={coverImage}
            alt={title}
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#160F0A]/88 via-[#18110B]/38 to-[#18110B]/22"
          />
        </>
      )}

      {/* Interactive light sheen on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: tilt.active ? 0.3 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 240, 214, 0.46), transparent 65%)`,
        }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-3 w-px bg-white/15"
      />

      <div className="relative z-10 pl-2 flex items-center justify-between">
        <span
          className="text-[11px] font-medium uppercase tracking-wider opacity-90"
          style={{ color: accentColor }}
        >
          {genre}
        </span>
        <BookOpen className="h-4 w-4 opacity-70" style={{ color: accentColor }} />
      </div>

      <div className="relative z-10 pl-2 my-auto">
        <h2
          className="font-serif-display text-2xl font-semibold leading-snug"
          style={{ color: '#FDFDFF' }}
        >
          {title}
        </h2>
      </div>

      <div
        className="relative z-10 pl-2 text-xs opacity-90 truncate"
        style={{ color: accentColor }}
      >
        {authorName}
      </div>
    </div>
  );
};

import { type CSSProperties } from 'react';

import { cn } from '@/lib/utils';

interface CourseCoverProps {
  id: string;
  title: string;
  /** Only the tint, without the monogram and shapes. */
  plain?: boolean;
  className?: string;
}

function hueOf(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) % 360;
}

function monogram(title: string): string {
  return title
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
}

/** Decorative course tile: tint derived from the course id, monogram from the title. */
export function CourseCover({ id, title, plain = false, className }: CourseCoverProps) {
  return (
    <div
      aria-hidden
      className={cn(
        'course-cover relative flex items-center justify-center overflow-hidden select-none',
        className,
      )}
      style={{ '--cover-hue': hueOf(id) } as CSSProperties}
    >
      {!plain && (
        <>
          <div className="absolute -top-6 -right-6 size-24 rounded-full bg-white/25 dark:bg-white/5" />
          <div className="absolute -bottom-8 -left-4 size-20 rounded-full bg-white/20 dark:bg-white/5" />
          <span className="relative text-2xl font-semibold tracking-tight">{monogram(title)}</span>
        </>
      )}
    </div>
  );
}

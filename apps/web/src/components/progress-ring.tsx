import { cn } from '@/lib/utils';

interface ProgressRingProps {
  /** 0..100. */
  value: number;
  label: string;
  size?: number;
  strokeWidth?: number;
  /** `progressbar` for live progress, `img` for a static figure next to one. */
  role?: 'progressbar' | 'img';
  className?: string;
}

export function ProgressRing({
  value,
  label,
  size = 112,
  strokeWidth = 10,
  role = 'progressbar',
  className,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const a11y =
    role === 'progressbar'
      ? {
          role,
          'aria-label': label,
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': clamped,
        }
      : { role, 'aria-label': `${label}: ${clamped}%` };

  return (
    <div
      {...a11y}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-primary/15"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span
        className="absolute font-semibold tabular-nums"
        style={{ fontSize: Math.round(size * 0.18) }}
        aria-hidden
      >
        {clamped}%
      </span>
    </div>
  );
}

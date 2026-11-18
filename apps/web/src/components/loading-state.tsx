import { Skeleton } from '@/components/ui/skeleton';

interface LoadingStateProps {
  /** Number of skeleton cards. */
  rows?: number;
  label?: string;
  className?: string;
}

export function LoadingState({ rows = 3, label = 'Loading…', className }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="bg-card overflow-hidden rounded-2xl border shadow-sm">
            <Skeleton className="h-28 rounded-none" />
            <div className="space-y-2 p-5">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

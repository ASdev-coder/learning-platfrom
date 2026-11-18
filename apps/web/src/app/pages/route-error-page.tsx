import { useRouteError } from 'react-router';

import { ErrorState } from '@/components/error-state';

/** Router error boundary (e.g. a lazy chunk failed to load after a deploy). */
export default function RouteErrorPage() {
  const error = useRouteError();
  console.error(error);
  return (
    <div className="bg-background flex min-h-svh items-center justify-center p-6">
      <ErrorState
        className="w-full max-w-xl border-solid shadow-sm"
        error={error}
        title="Something went wrong"
        onRetry={() => window.location.reload()}
      />
    </div>
  );
}

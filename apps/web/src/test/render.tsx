import { type MeDto } from '@edtech/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { Providers } from '@/app/providers';
import { routes } from '@/app/router';
import { createQueryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';
import { db, issueTokens, toMe, USERS } from '@/test/db';

export type TestUser = keyof typeof USERS;

/** Puts a valid session for a seeded user into `authStore` (as if they had logged in). */
export function signInAs(who: TestUser): MeDto {
  const user = db.users.find((u) => u.id === USERS[who].id);
  if (!user) throw new Error(`Unknown test user ${who}`);
  const me = toMe(user);
  useAuthStore
    .getState()
    .setSession({ ...issueTokens(user.id), tokenType: 'Bearer', expiresIn: 900, user: me });
  return me;
}

interface RenderAppOptions {
  /** Signed-in user; omit for a guest. */
  as?: TestUser;
}

/** Renders the whole app (real routes, guards, providers) at `path`. */
export function renderApp(path: string, { as }: RenderAppOptions = {}) {
  if (as) signInAs(as);
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const utils = render(
    <Providers queryClient={queryClient} devtools={false}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { ...utils, user, router, queryClient };
}

/** Current pathname of the memory router. */
export function currentPath(router: ReturnType<typeof renderApp>['router']): string {
  return router.state.location.pathname;
}

export { screen };

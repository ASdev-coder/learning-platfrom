import { setupServer } from 'msw/node';

import { handlers } from '@/test/handlers';

export const server = setupServer(...handlers);

/** `METHOD /path` of every request that reached MSW in the current test. */
export const requestLog: string[] = [];

server.events.on('request:start', ({ request }) => {
  requestLog.push(`${request.method} ${new URL(request.url).pathname}`);
});

/** Number of logged requests matching `METHOD /path`. */
export function countRequests(entry: string): number {
  return requestLog.filter((r) => r === entry).length;
}

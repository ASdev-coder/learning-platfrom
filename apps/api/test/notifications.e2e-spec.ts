import { API_ROUTE_PATTERNS, type NotificationFeedDto } from '@edtech/shared';

import { EMAILS, type Fixtures, loadFixtures } from './utils/fixtures';
import { bearer, createTestApp, login, type TestApp } from './utils/test-app';

const routes = API_ROUTE_PATTERNS.me;

/**
 * Regression for "Mark all as read leaves the newest notification unread".
 * `notifications.created_at` kept PostgreSQL's microsecond precision, while the feed cursor carries
 * a JS Date (milliseconds). The cursor of a row created by now() was then earlier than the row itself,
 * so `upTo` skipped it, `after` returned it again and `before` skipped rows of the same millisecond.
 */

describe('Notifications feed cursor (e2e)', () => {
  let testApp: TestApp;
  let fixtures: Fixtures;
  let auth: ReturnType<typeof bearer>;

  beforeAll(async () => {
    testApp = await createTestApp();
    fixtures = await loadFixtures(testApp.dataSource);
    const { accessToken } = await login(testApp, EMAILS.student);
    auth = bearer(accessToken);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await testApp.dataSource.query('DELETE FROM notifications');
  });

  /** Inserts the student's notifications with exact timestamps, microseconds included, as now() does. */
  async function insertNotifications(...createdAt: string[]): Promise<void> {
    const { student } = fixtures.users;
    const { course } = fixtures.courses.other;
    for (const time of createdAt) {
      await testApp.dataSource.query(
        `INSERT INTO notifications (user_id, type, course_id, course_title, created_at)
         VALUES ($1, 'enrolled', $2, $3, $4)`,
        [student.id, course.id, course.title, time],
      );
    }
  }

  async function getFeed(
    query: Record<string, string | number> = {},
  ): Promise<NotificationFeedDto> {
    const res = await testApp.http().get(routes.notifications).query(query).set(auth).expect(200);
    return res.body as NotificationFeedDto;
  }

  it('marks the newest notification as read even if its created_at has microseconds', async () => {
    await insertNotifications('2026-01-01T10:00:00.123456Z', '2026-01-01T10:00:05.654321Z');
    const { items } = await getFeed();
    expect(items).toHaveLength(2);

    const res = await testApp
      .http()
      .post(routes.notificationsRead)
      .set(auth)
      .send({ upTo: items[0]?.cursor })
      .expect(200);
    expect(res.body).toEqual({ count: 0 });

    const unread = await testApp.http().get(routes.notificationsUnreadCount).set(auth).expect(200);
    expect(unread.body).toEqual({ count: 0 });
    expect((await getFeed()).items.every((n) => n.readAt !== null)).toBe(true);
  });

  it('does not return the cursor notification again when polling with `after`', async () => {
    await insertNotifications('2026-01-01T10:00:05.654321Z');
    const { items } = await getFeed();
    expect(items).toHaveLength(1);

    const newer = await getFeed({ after: items[0]?.cursor ?? '' });
    expect(newer.items).toEqual([]);
  });

  it('pages back with `before` without skipping notifications of the same millisecond', async () => {
    await insertNotifications('2026-01-01T10:00:05.654100Z', '2026-01-01T10:00:05.654321Z');

    const seen: string[] = [];
    let before: string | undefined;
    for (let page = 0; page < 5; page++) {
      const feed = await getFeed(before ? { limit: 1, before } : { limit: 1 });
      seen.push(...feed.items.map((n) => n.id));
      if (!feed.hasMore) break;
      before = feed.items.at(-1)?.cursor;
    }

    expect(seen).toHaveLength(2);
    expect(new Set(seen).size).toBe(2);
  });

  it('falls back to the cursor time when the cursor notification no longer exists', async () => {
    await insertNotifications('2026-01-01T10:00:00.123456Z', '2026-01-01T10:00:05.654321Z');
    const { items } = await getFeed();
    expect(items).toHaveLength(2);

    await testApp.dataSource.query('DELETE FROM notifications WHERE id = $1', [items[0]?.id]);

    const res = await testApp
      .http()
      .post(routes.notificationsRead)
      .set(auth)
      .send({ upTo: items[0]?.cursor })
      .expect(200);
    expect(res.body).toEqual({ count: 0 });
  });
});

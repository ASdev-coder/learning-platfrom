# NOTES: bug-notifications ("Mark all as read" leaves the newest notification unread)

## TL;DR

`notifications.created_at` was a `timestamptz` with PostgreSQL's default **microsecond** precision,
while the feed cursor carries `createdAt` as a JS `Date`, which has **millisecond** precision.
The cursor of the newest notification is therefore slightly _earlier_ than the stored row
(`18:06:16.151` vs `18:06:16.151474`), so `(created_at, id) <= (cursorTime, cursorId)` in
`markReadUpTo` never matches that row.

**Fix:** store `created_at` with millisecond precision (`timestamptz(3)`), so a cursor round-trips
exactly: entity change and a hand-written migration. No API or frontend changes.

## How I reproduced it

1. `pnpm db:up && pnpm seed && pnpm dev`, signed in as `student@learn.test`.
2. Enrolled in a new course ("Testing JavaScript Applications"): a **1** appeared next to "Notifications".
3. Notifications → **Mark all as read**: the badge stayed at 1 and the top notification kept its
   unread dot, also after a page reload. I also noticed that this newest notification was
   **shown twice** in the list.
4. DevTools → Network, the request sent by the button:
   - `POST /me/notifications/read`, body `{ "upTo": "MjAyNi0xMi0xMVQxODowNjoxNi4xNTFa..." }`
   - response `200 OK`, `{ "count": 1 }`. According to the controller, `count` is the
     **unread count left after marking**, so the server itself says nothing changed.
   - The cursor is base64url of `2026-12-11T18:06:16.151Z|41e4e7e3-3615-4b4b-bfd6-97ec80ea7673`.
5. The database (`select * from notifications order by created_at desc`):

   | course                          | created_at (UTC)               | read_at  |
   | ------------------------------- | ------------------------------ | -------- |
   | Testing JavaScript Applications | 2026-12-11 18:06:16.**151474** | NULL     |
   | Docker and CI for Web Teams     | 2026-12-11 18:02:48.147359     | 18:09:25 |
   | Web Accessibility Essentials    | 2026-12-11 18:02:25.651786     | 18:03:02 |

   `18:06:16.151474 > 18:06:16.151`. The `read_at` values show the exact pattern from the ticket:
   each click marked everything **except the notification that was newest at that moment**
   (at 18:03 "Docker" was the newest and stayed unread; at 18:09 it was "Testing").

## Hypotheses I checked

| #   | Hypothesis                                                  | How I checked                                                                    | Result                                                                   |
| --- | ----------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1   | Frontend only: stale cache, badge not invalidated           | Page reload; Network tab                                                         | Rejected: the state survives a reload, and the server answers `count: 1` |
| 2   | The button sends no request                                 | Network tab                                                                      | Rejected: `POST /me/notifications/read` is sent and returns 200          |
| 3   | The update targets a wrong user or notification type        | Row's `user_id` and `type` match the older notifications, which _did_ get marked | Rejected                                                                 |
| 4   | Wrong comparison operator (`<` instead of `<=`)             | `common/pagination/cursor.ts`: `upTo` maps to `<=`                               | Rejected: the operator is correct, the compared _value_ is wrong         |
| 5   | Timestamp precision mismatch (µs in DB vs ms in the cursor) | Decoded cursor vs `created_at` in the DB                                         | **Confirmed**                                                            |
| 6   | A recent commit introduced the regression                   | `git log`: the repository has a single "initial commit"                          | History doesn't help; the root cause was found in the code               |

## What I found

The full path of the value:

1. `NotificationsRepository.insert()` does not pass `createdAt`, so the DB default `now()` sets it
   with microseconds.
2. TypeORM maps `timestamptz` to a JS `Date`: **microseconds are lost here**.
3. `encodeCursor()` serializes that `Date` (`toISOString()`, ms) and sends it to the web.
4. The web sends the newest cursor back as `upTo`; `decodeCursor()` turns it into a `Date` again.
5. `cursorWhere('upTo')` builds the row-value comparison `(created_at, id) <= (:cursorTime, :cursorId)`.
   PostgreSQL compares `created_at` first: `.151474 > .151`, so the row counts as _newer_ than the cursor
   and `id` is never compared.

Seeded notifications have whole-second timestamps (e.g. `02:00:00`), so they round-trip exactly.
The bug only affects notifications created at runtime by `now()`, i.e. exactly the "I just enrolled" case.
Without git history I can't confirm what changed to break it; this is consistent with "it used to work".

The same `cursorWhere` helper is used by the feed (`findFeed`), so the mismatch has more symptoms:

- `after` (`>`): polling `GET /me/notifications?after=<newest>` returns the newest row again. This is
  the **duplicate** I saw in the list.
- `before` (`<`): a notification created in the same millisecond as the cursor row, but earlier,
  is **skipped** when paging back (`.654100 > .654`, so it falls outside `< cursor`).

## The fix and why this way

- `apps/api/src/modules/notifications/entities/notification.entity.ts`:
  `@CreateDateColumn({ type: 'timestamptz', precision: 3 })`
- `apps/api/src/database/migrations/1797014334000-NotificationsCreatedAtMsPrecision.ts`:
  `ALTER TABLE "notifications" ALTER COLUMN "created_at" TYPE TIMESTAMP(3) WITH TIME ZONE`.

Why:

- It removes the root cause, the precision mismatch between the column and the cursor, instead of
  patching one query. All three cursor comparisons (`upTo`, `after`, `before`) become correct at once.
- The cursor format and the API contract stay the same; no frontend change is needed.
- The `(user_id, created_at, id)` index keeps working; PostgreSQL rebuilds it as part of the `ALTER`.

Trade-off: existing `created_at` values are **rounded to milliseconds**, which is irreversible
(`down` restores the type, not the lost digits). The change is at most +-0.5 ms per row; the order is
preserved, and equal timestamps are still ordered by `id`, the cursor's tie-breaker. The sub-millisecond
digits were never exposed by the API anyway, since TypeORM reads them into a `Date`.

The migration is **written by hand**: I didn't use `pnpm migration:generate`, because TypeORM may emit
`DROP COLUMN` + `ADD COLUMN` for a precision change, which would wipe all `created_at` values.

Alternatives I considered and did not choose:

- **Compare against the cursor row fetched by id**:
  `(created_at, id) <= (SELECT created_at, id FROM notifications WHERE id = :cursorId)`.
  No data change, but the column/`Date` mismatch stays in the schema as a trap, and it breaks if the
  cursor row is deleted. A valid option; I preferred fixing the source of the mismatch.
- **`date_trunc('milliseconds', created_at)` in the comparison**: not index-friendly, and comparing in ms
  while ordering in µs is inconsistent, which can skip or duplicate rows in pagination. Rejected.
- **Keep microseconds in the cursor** (read `created_at::text` instead of `Date`): every read of the
  column would have to change. Too invasive for this bug. Rejected.
- **Frontend workaround** (optimistically clear the badge or hide the dot): hides the symptom, while the
  data stays wrong. Rejected.

## Verification

- `pnpm migration:run` applied the migration; `created_at` values now have 3 fractional digits.
- UI: the duplicate disappeared, **Mark all as read** clears the badge and the dot,
  and the response is `{ "count": 0 }`.
- Enrolled in another course and repeated: the fresh notification is marked as read on the first click.
- e2e regression test `apps/api/test/notifications.e2e-spec.ts`, one case per symptom:
  `upTo` (mark all as read), `after` (duplicate) and `before` (skipped row). Notifications are
  inserted with raw SQL and microsecond timestamps, the way `now()` creates them: inserting through
  TypeORM would round them to ms in a JS `Date` and hide the bug.
- I checked that the test catches the bug: with the migration removed, all 3 cases fail
  (`{ "count": 1 }` instead of `{ "count": 0 }`; `after` returns the newest notification again;
  paging with `before` sees 1 of 2 notifications). With the migration, all 3 pass.

## AI usage

I used Claude (Claude Code) as an assistant during the whole task: environment setup, debugging
steps, reading the code and choosing the fix.

**Accepted:**

- The debugging plan: Network tab → DB → code, with a list of hypotheses to check.
- Decoding the base64 cursor, which pointed straight at the ms vs µs mismatch.
- The fix (column precision) and writing the migration by hand instead of `migration:generate`.

**Rejected or corrected:**

- **Moving the DB to port 5434.** The local PostgreSQL 18 service already listened on 5433, and the AI
  suggested `POSTGRES_PORT=5434` plus editing `DATABASE_URL`. Rejected: I didn't want to change the
  project's configuration. Instead I stopped the local PostgreSQL service for the duration of the task.
- **Reading `{ "count": 1 }` as "1 notification marked".** It is the unread count left; the AI corrected
  this after reading the controller.
- **`date_trunc` in the query and microseconds in the cursor.** Both were listed as options and rejected
  for the reasons above.
- **I questioned whether the migration loses data.** No rows or columns are dropped, but rounding to ms
  is irreversible. I accepted this trade-off and documented it above.

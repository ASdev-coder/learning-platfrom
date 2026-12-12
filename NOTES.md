# NOTES: bug-notifications ("Mark all as read" leaves the newest notification unread)

## TL;DR

The feed cursor stores a row's position as a JS `Date`, which has **millisecond** precision, while
`notifications.created_at` is filled by PostgreSQL's `now()` with **microsecond** precision. The
cursor of the newest notification is therefore slightly _earlier_ than the row itself
(`18:06:16.151` vs `18:06:16.151474`), so `(created_at, id) <= (cursorTime, cursorId)` in
`markReadUpTo` never matches that row.

**Final fix:** `cursorWhere` (`apps/api/src/common/pagination/cursor.ts`) compares with the **exact
`created_at` of the cursor row, read from the table by its id** in the same SQL statement. The
cursor's own (ms) time is only a fallback if that row no longer exists. No migration, no data change,
no API or frontend change.

My first fix changed the column to `timestamptz(3)` with a migration. It worked, but after reviewing
it I replaced it; see [First version and why I replaced it](#first-version-and-why-i-replaced-it).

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

1. `NotificationsRepository.insert()` does not pass `createdAt`, so the column default `now()` sets it
   with microseconds.
2. TypeORM maps `timestamptz` to a JS `Date`: **microseconds are lost here**.
3. `encodeCursor()` serializes that `Date` (`toISOString()`, ms) and sends it to the web.
4. The web sends the newest cursor back as `upTo`; `decodeCursor()` turns it into a `Date` again.
5. `cursorWhere('upTo')` builds the row-value comparison `(created_at, id) <= (:cursorTime, :cursorId)`.
   PostgreSQL compares `created_at` first: `.151474 > .151`, so the row counts as _newer_ than the cursor
   and `id` is never compared.

So the bug is the assumption in `cursorWhere` that the cursor's time is the row's exact position.
The cursor's `id` is exact; its time is not.

Seeded notifications have whole-second timestamps (e.g. `02:00:00`), so they round-trip exactly.
The bug only affects notifications created at runtime by `now()`, i.e. exactly the "I just enrolled" case.
Without git history I can't confirm what changed to break it; this is consistent with "it used to work".

The same `cursorWhere` helper is used by the feed (`findFeed`), so the mismatch has more symptoms:

- `after` (`>`): polling `GET /me/notifications?after=<newest>` returns the newest row again. This is
  the **duplicate** I saw in the list.
- `before` (`<`): a notification created in the same millisecond as the cursor row, but earlier,
  is **skipped** when paging back (`.654100 > .654`, so it falls outside `< cursor`).

## The fix (final version)

- `apps/api/src/common/pagination/cursor.ts`: `cursorWhere` takes a new `table` argument and compares
  with `COALESCE((SELECT created_at FROM <table> WHERE id = :cursorId), :cursorTime)` instead of
  `:cursorTime`.
- `apps/api/src/modules/notifications/notifications.repository.ts`: both calls pass `'notifications'`.

The SQL of "Mark all as read" now looks like this:

```sql
UPDATE "notifications" SET "read_at" = now()
WHERE user_id = $1 AND read_at IS NULL
  AND (created_at, id) <= (
    COALESCE(
      (SELECT cursor_row.created_at FROM "notifications" cursor_row WHERE cursor_row.id = $2),
      CAST($3 AS timestamptz)
    ),
    $2
  )
```

Why this way:

- It fixes the wrong assumption where it lives, in the cursor comparison, instead of adapting the data
  to it. All three comparisons (`upTo`, `after`, `before`) are fixed at once.
- The exact time stays inside SQL. Reading the cursor row in the service first would not help:
  TypeORM would put it into a JS `Date` and drop the microseconds again.
- No migration and no data change: nothing is rewritten or locked on deploy.
- Ordering stays by the real creation time (µs), so notifications are never reordered.
- The cursor format and the API contract are unchanged. Cursors already held by open tabs keep working,
  because the time now comes from the DB.
- The subquery is not correlated, so PostgreSQL runs it once per statement (a primary-key lookup);
  the `(user_id, created_at, id)` index is still used for the row comparison.

Trade-off: if the cursor row was deleted (e.g. by the cascade from a deleted course), the comparison
falls back to the cursor's millisecond time, i.e. the old imprecise behaviour, only in that edge case.
Without the fallback the subquery would return `NULL`, the row comparison would be `NULL` and nothing
would match.

## First version and why I replaced it

**What I did first** (see the first `fix(notifications)` commit): stored `created_at` with millisecond
precision, so that a cursor round-trips exactly.

- Entity: `@CreateDateColumn({ type: 'timestamptz', precision: 3 })`.
- Migration, written by hand: `ALTER TABLE "notifications" ALTER COLUMN "created_at" TYPE TIMESTAMP(3) WITH TIME ZONE`.
  Not `pnpm migration:generate`, because TypeORM may emit `DROP COLUMN` + `ADD COLUMN` for a precision
  change, which would wipe all `created_at` values.

It worked: the UI was fixed and the same e2e tests passed.

**Why I replaced it.** Reviewing it, I realised it changes the data to fit the code, instead of fixing
the code:

1. **Data change.** Every existing `created_at` is rounded to ms. This is irreversible: `down` restores
   the type, not the lost digits.
2. **Deploy cost.** Reducing a column's precision makes PostgreSQL rewrite the whole table and rebuild
   its index under an `ACCESS EXCLUSIVE` lock. On a large notifications table, enrollments (which insert
   notifications) and feed reads would wait for the whole migration.
3. **A new race.** Notifications created within the same millisecond get equal `created_at` and are then
   ordered by `id`, a random UUID. A notification created right after the one the user saw can sort
   _before_ it: "Mark all as read" marks it although it was never shown, and `after` polling never
   returns it. Without rounding this needs two inserts within the same microsecond.
4. **Open tabs break once more after deploy.** JS truncates (`.151600 → .151`), while PostgreSQL rounds
   when the precision is reduced (`.151600 → .152`). A cursor issued before the migration misses its row
   again.
5. **The fragile assumption stays in `cursor.ts`.** Any other table paged with these cursors and filled
   by `now()` would hit the same bug.

**How I reworked it:**

1. Reverted the migration on my local DB (`migration:revert`), removed the migration file and restored
   the entity to its original state.
2. Changed `cursorWhere` and its two calls, as described above.
3. Kept the e2e tests unchanged: they check behaviour, not implementation, and pass with the new fix.
   Added a fourth case for the fallback.

## Tests

`apps/api/test/notifications.e2e-spec.ts`, an e2e regression test with one case per symptom plus the
fallback:

1. **`upTo`**: "Mark all as read" with the newest notification's cursor leaves `{ "count": 0 }`.
2. **`after`**: polling with the newest cursor returns no notifications, so there is no duplicate.
3. **`before`**: paging back one by one sees both notifications created in the same millisecond.
4. **Fallback**: if the cursor's notification was deleted, "Mark all as read" still marks the older ones.

Notifications are inserted with raw SQL and microsecond timestamps, the way `now()` creates them:
inserting through TypeORM would round them to ms in a JS `Date` and hide the bug.

I checked that the tests catch the bug: against the original `cursor.ts` and repository, cases 1–3 fail
(`{ "count": 1 }` instead of `{ "count": 0 }`; `after` returns the newest notification again; paging
with `before` sees 1 of 2 notifications), and case 4 passes, since the original code doesn't depend on
the cursor row. With the fix, all 4 pass. Case 4 protects the fallback: without `COALESCE` nothing
would be marked.

Run (needs `pnpm db:up`; the e2e setup recreates `learn_test` and applies all migrations):

    pnpm --filter @edtech/api test:e2e

## Verification

- After reverting the first version, `created_at` is back to microsecond precision, so the bug is
  reproducible at the data level. A fresh notification from a new enrollment has 6 fractional digits.
- UI: **Mark all as read** clears the badge and the dot on the first click, the response is
  `{ "count": 0 }`, and the newest notification is no longer shown twice.
- `pnpm turbo run lint typecheck test build` passes.

## AI usage

I used Claude (Claude Code) as an assistant during the whole task: environment setup, debugging
steps, reading the code and choosing the fix.

**Accepted:**

- The debugging plan: Network tab → DB → code, with a list of hypotheses to check.
- Decoding the base64 cursor, which pointed straight at the ms vs µs mismatch.
- Writing the first version's migration by hand instead of `migration:generate`.
- The final fix design (exact time of the cursor row in SQL, with a fallback) and the fallback test.

**Rejected or corrected:**

- **Moving the DB to port 5434.** The local PostgreSQL 18 service already listened on 5433, and the AI
  suggested `POSTGRES_PORT=5434` plus editing `DATABASE_URL`. Rejected: I didn't want to change the
  project's configuration. Instead I stopped the local PostgreSQL service for the duration of the task.
- **Reading `{ "count": 1 }` as "1 notification marked".** It is the unread count left; the AI corrected
  this after reading the controller.
- **The column-precision fix.** The AI first recommended it as the root-cause fix, and I implemented it.
  I first asked whether the migration loses data (no rows are dropped, but the rounding is
  irreversible). Later I questioned the approach itself: truncating data in the DB instead of fixing the
  backend. The AI re-evaluated, agreed and added the deploy-lock and race arguments; I replaced the
  first version.
- **`date_trunc` in the query and microseconds in the cursor.** Both were listed as options and
  rejected: `date_trunc` doesn't use the index well and compares in ms while ordering in µs, which can
  skip or duplicate rows; microseconds in the cursor would change `CursorPosition`, the mapper and every
  read of the column.
- **The `before` symptom.** The AI first described it as "a row can be returned twice"; writing the
  test showed the opposite: a row created in the same millisecond is skipped.

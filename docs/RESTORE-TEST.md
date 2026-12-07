# Restore test — prove the backup actually works

**Rule: a backup that has never been restore-tested is not a backup.**
Run this test **once a month** (put a reminder in the Vault — 9:30 PM nudge
is a good moment to remember it). A backup file sitting on disk proves
nothing until a database has been rebuilt from it.

## What you need

- The newest backup file from `~/kayes-ai-backups/`
  (e.g. `kayes-ai-vault-2026-12-08_0200.dump.gz.age`).
- The matching `.sha256` sidecar file.
- The decryption secret: your age private key, or the gpg passphrase.
- A throwaway **empty** database to restore into. Never restore-test into
  the live Neon database — a restore can overwrite live data.

## Step 1 — Create an EMPTY test database

**Option A — Neon branch (easiest, $0, no install):**
Neon dashboard → your project → Branches → Create branch
(e.g. name it `restore-test`). Copy that branch's connection string —
that is your `TEST_DATABASE_URL`. A branch is a copy-on-write empty
database; deleting the branch afterwards costs nothing.

**Option B — local Postgres (if installed):**
```bash
createdb kayes_ai_restore_test
# TEST_DATABASE_URL=postgresql://localhost/kayes_ai_restore_test
```

## Step 2 — Verify the backup file, then decrypt + restore

```bash
cd ~/kayes-ai-backups

# 1. Checksum — the file must be exactly what the backup script wrote.
sha256sum -c kayes-ai-vault-<date>.dump.gz.age.sha256
# Must print: kayes-ai-vault-<date>.dump.gz.age: OK
# (On Git Bash / Windows the same command works. macOS: shasum -a 256 -c.)

# 2. Decrypt, gunzip, restore into the EMPTY test database.
#    age version:
age -d -o - kayes-ai-vault-<date>.dump.gz.age | gunzip -c | pg_restore -d "$TEST_DATABASE_URL" --no-owner --no-privileges
#    gpg version:
gpg -d kayes-ai-vault-<date>.dump.gz.gpg | gunzip -c | pg_restore -d "$TEST_DATABASE_URL" --no-owner --no-privileges
#    unencrypted version (only if the backup was stored unencrypted):
gunzip -c kayes-ai-vault-<date>.dump.gz | pg_restore -d "$TEST_DATABASE_URL" --no-owner --no-privileges
```

`--no-owner --no-privileges` is needed because the Neon role that owns the
live objects does not exist in the test database — without these flags the
restore fails on ownership errors that don't matter for a test.

Expected: `pg_restore` finishes with no `ERROR` lines (a few `WARNING`s
about extensions are normal). If it fails, the backup is broken — stop and
fix the backup routine before the next nightly run.

## Step 3 — Verification queries (test DB vs live DB)

Run the same count queries against **both** databases and compare.
The numbers must match exactly.

```sql
-- Run with:  psql "$TEST_DATABASE_URL" -c "..."   and   psql "$DATABASE_URL" -c "..."
SELECT 'Book',        count(*) FROM "Book";
SELECT 'BookNote',    count(*) FROM "BookNote";
SELECT 'DayEntry',    count(*) FROM "DayEntry";
SELECT 'Habit',       count(*) FROM "Habit";
SELECT 'HabitCheck',  count(*) FROM "HabitCheck";
SELECT 'InboxEntry',  count(*) FROM "InboxEntry";
SELECT 'Video',       count(*) FROM "Video";
SELECT 'Podcast',     count(*) FROM "Podcast";
SELECT 'Idea',        count(*) FROM "Idea";
```

Or as one query per database:

```sql
SELECT
  (SELECT count(*) FROM "Book")        AS books,
  (SELECT count(*) FROM "BookNote")    AS book_notes,
  (SELECT count(*) FROM "DayEntry")    AS days,
  (SELECT count(*) FROM "Habit")       AS habits,
  (SELECT count(*) FROM "HabitCheck")  AS habit_checks,
  (SELECT count(*) FROM "InboxEntry")  AS inbox,
  (SELECT count(*) FROM "Video")       AS videos,
  (SELECT count(*) FROM "Podcast")     AS podcasts,
  (SELECT count(*) FROM "Idea")        AS ideas;
```

Also spot-check one real row so you know the *content* survived, not just
the counts:

```sql
SELECT title, "currentPage", "totalPages" FROM "Book" WHERE status = 'READING' LIMIT 3;
SELECT date, "pagesRead" FROM "DayEntry" ORDER BY date DESC LIMIT 3;
SELECT "rawText" FROM "InboxEntry" ORDER BY "createdAt" DESC LIMIT 3;
```

**Pass =** all counts identical between test and live, and the spot-check
rows show real content. If any count differs, the backup is incomplete —
investigate before trusting it.

## Step 4 — Clean up + record

1. Delete the Neon test branch (dashboard → Branches → Delete), or
   `dropdb kayes_ai_restore_test` for a local test DB.
2. Write the result in the Vault (DayEntry learnings or a note):
   `Restore test <date>: PASS — <file name>, counts matched (Books N, Notes N, Days N, …).`
   If it FAILED, write that too, and what you will fix.

## If the restore fails

- `pg_restore: error: ...` on ownership/privileges → you forgot
  `--no-owner --no-privileges`; retry with them.
- Checksum mismatch → the backup file is corrupted or was edited; use the
  previous day's backup and check the disk.
- Decryption fails → wrong age key / wrong gpg passphrase. The backup is
  unreadable — this is exactly what the monthly test is for. Fix the key
  storage (see `README.md`) and re-test with the next nightly backup.
- Counts differ → the dump may have run mid-write, or the live DB changed
  between the backup and the test. Re-run the live counts at the same
  moment; if the gap persists, the backup routine needs fixing.

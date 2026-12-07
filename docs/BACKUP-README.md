# Backup routine — staging pack (coordinator merges into `complete/`)

Nightly encrypted `pg_dump` of the Neon database, kept on Kayes's PC.
$0 — only `pg_dump`, `gzip`, `age`/`gpg` and `sha256sum`.

## Files

| Staging file | Merge destination |
|---|---|
| `scripts/backup.sh` | `complete/scripts/backup.sh` (make executable: `chmod +x scripts/backup.sh`) |
| `RESTORE-TEST.md` | `complete/RESTORE-TEST.md` (or `docs/RESTORE-TEST.md`) |
| `README.md` (this file) | do not ship — staging notes only |

## Where backups live

`BACKUP_DIR`, default **`~/kayes-ai-backups`** on the PC running the script
(override: `BACKUP_DIR=/some/other/path ./backup.sh`). Each backup:

- `kayes-ai-vault-YYYY-MM-DD_HHMM.dump.gz.age` — age-encrypted (preferred), or
- `kayes-ai-vault-YYYY-MM-DD_HHMM.dump.gz.gpg` — gpg-encrypted, or
- `kayes-ai-vault-YYYY-MM-DD_HHMM.dump.gz` — **unencrypted**, only when
  neither age nor gpg is usable (the script prints a loud warning then).
- Plus a `<name>.sha256` sidecar file for integrity checks.

Only the **last 7 daily backups** are kept; older ones are pruned
automatically (`BACKUP_KEEP_DAYS` overrides the 7).

The script prints the backup's size and SHA-256 every run, and exits
non-zero if `DATABASE_URL` is missing, `pg_dump` is missing, or the dump
fails / is empty. **No credentials are in the script** — `DATABASE_URL`
comes only from the environment (or from a private file you point at with
`BACKUP_ENV_FILE`, `chmod 600`, containing one line:
`DATABASE_URL=postgresql://...`).

## How to run nightly

### Windows PC (Git Bash) — Task Scheduler

1. Install PostgreSQL client tools so `pg_dump` is on PATH
   (PostgreSQL installer, or `choco install postgresql` — client tools only).
2. Install `age` (preferred) **or** make sure `gpg` is available, and set
   the key:
   - age: `AGE_PUBLIC_KEY=age1...` (your public key; keep the private key
     somewhere safe — without it the backups cannot be restored).
   - gpg: `BACKUP_PASSPHRASE_FILE=C:\Users\<you>\.kayes-ai-backup-pass.txt`
     (`chmod 600` equivalent: right-click → Properties → Security, only you).
3. Create a private env file `C:\Users\<you>\.kayes-ai-backup.env`
   (`DATABASE_URL=postgresql://...` — Neon **pooled** string is fine for
   `pg_dump`) and set it readable only by you.
4. Task Scheduler → Create Task → Trigger: Daily, 02:00 → Action:
   Start a program:
   - Program: `C:\Program Files\Git\bin\bash.exe`
   - Arguments: `-lc "BACKUP_ENV_FILE=$HOME/.kayes-ai-backup.env AGE_PUBLIC_KEY=age1... /c/Users/<you>/kayes-ai/scripts/backup.sh >> $HOME/kayes-ai-backups/backup.log 2>&1"`
   - Adjust the script path to wherever the repo lives on the PC.
   - Tick "Run whether user is logged on or not" only if the PC stays on
     with your account; otherwise "Run only when user is logged on".
   - **Never paste the real `DATABASE_URL` into the task itself** — it lives
     only in the private env file.

### Linux — cron

```cron
# Nightly Vault backup, 02:00 local time. DATABASE_URL lives in the private
# env file (chmod 600), never in the crontab.
0 2 * * * BACKUP_ENV_FILE=$HOME/.kayes-ai-backup.env AGE_PUBLIC_KEY=age1... /path/to/kayes-ai/scripts/backup.sh >> $HOME/kayes-ai-backups/backup.log 2>&1
```

Check it ran: `tail ~/kayes-ai-backups/backup.log` — every run logs the
file name, size and SHA-256. If the PC was off at 02:00 the run is missed;
run `./backup.sh` by hand the next morning (a missed night is not a
disaster — 7 days are kept).

## The 3-2-1 rule, here

Keep **3 copies** of the data, on **2 different media/types**, with **1 offsite**:

1. **Neon cloud Postgres — the primary copy.** The live database. Encrypted
   at rest by Neon, but it is still one copy in one place.
2. **PC backup (`~/kayes-ai-backups`) — the second copy, different device.**
   The nightly `pg_dump` from this script. Protects against a cloud-side
   problem (accidental delete, Neon issue, account problem).
3. **Encrypted offsite copy — the third copy, somewhere else.** Once a week,
   copy the newest encrypted `.age` / `.gpg` file to a place that is not
   this PC and not Neon — e.g. a USB stick kept elsewhere, or an encrypted
   file in Google Drive. **Only ever copy the encrypted file offsite** —
   an unencrypted backup contains diary and private notes in plain form.
   The offsite copy protects against the PC being lost, stolen or broken.

2 copies is not 3-2-1. The offsite copy is the part people skip — that is
the one that saves you when the laptop dies.

## Restore

See **`RESTORE-TEST.md`**: decrypt → `gunzip` → `pg_restore` into an empty
test database (Neon branch or local Postgres), compare row counts against
live (`Book`, `BookNote`, `DayEntry`, `Habit`, `HabitCheck`, `InboxEntry`,
`Video`, `Podcast`, `Idea`), spot-check real rows. **Do the restore test
once a month — a backup that has never been restore-tested is not a backup.**

Quick decrypt reminder:

```bash
age -d -o backup.dump.gz kayes-ai-vault-<date>.dump.gz.age   # needs your age private key
gpg -d -o backup.dump.gz kayes-ai-vault-<date>.dump.gz.gpg   # needs the passphrase
gunzip -c backup.dump.gz | pg_restore -d "$DATABASE_URL" --no-owner --no-privileges
```

## Verification done in this pack

- `bash -n scripts/backup.sh` — syntax check passed.
- `shellcheck` was **not** available on this VM, so no shellcheck run.
  The script avoids the usual shellcheck complaints on purpose
  (`set -euo pipefail`, quoted variables, `IFS= read -r` loop), but run
  `shellcheck scripts/backup.sh` on the PC before the first scheduled run.
- `pg_dump` / `age` are **not** installed on this VM, so no real backup
  was taken here. The first real run must be on Kayes's PC (or any machine
  with `pg_dump` + the Neon `DATABASE_URL`) — that first run, plus the
  first restore test, is the real verification.

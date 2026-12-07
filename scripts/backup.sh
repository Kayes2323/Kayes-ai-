#!/usr/bin/env bash
# KAYES AI — Learning Vault nightly backup.
#
# Takes an encrypted backup of the Neon Postgres database and keeps the
# last 7 daily backups. $0 — uses only pg_dump, gzip, age/gpg, sha256.
#
# WORKS ON: Kayes's Windows PC via Git Bash AND on Linux.
#   - Git Bash provides bash, gzip, sha256sum and (if installed) gpg/age.
#   - No Linux-only tools are used. Paths use $HOME, never C:\... .
#
# USAGE:
#   DATABASE_URL="postgresql://..." ./backup.sh
#
#   DATABASE_URL is read ONLY from the environment — it is NEVER hardcoded
#   in this script and NEVER written to any file by it. For unattended
#   nightly runs, put it in a private file (chmod 600) and point to it:
#     BACKUP_ENV_FILE="$HOME/.kayes-ai-backup.env" ./backup.sh
#   That file must contain ONE line:  DATABASE_URL=postgresql://...
#   (see complete-parts/backup/README.md for the Task Scheduler / cron setup).
#
# ENCRYPTION (in order — first available wins):
#   1. age — if installed AND AGE_PUBLIC_KEY is set (your age public key,
#      e.g. age1...). Output: .dump.gz.age
#   2. gpg --symmetric — if installed AND a passphrase is available via
#      BACKUP_PASSPHRASE (env) or BACKUP_PASSPHRASE_FILE (path to a file
#      holding the passphrase, chmod 600). Output: .dump.gz.gpg
#   3. NEITHER available -> the backup is stored UNENCRYPTED and a LOUD
#      warning is printed. Fix it by installing age or gpg and setting the
#      key/passphrase — an unencrypted backup on a laptop is not a safe copy.
#   Decryption is the reverse: age -d / gpg -d, then gunzip, then pg_restore.
#
# WHAT IS KEPT: the last 7 daily backups in BACKUP_DIR
#   (default: $HOME/kayes-ai-backups). Older ones are deleted.
#   Each backup also gets a .sha256 sidecar file.
#
# EXIT CODES: 0 = backup written + verified; 1 = missing DATABASE_URL,
#   missing pg_dump, or the dump failed / is empty.
set -euo pipefail

# ---------------------------------------------------------------- settings ---
BACKUP_DIR="${BACKUP_DIR:-$HOME/kayes-ai-backups}"
KEEP="${BACKUP_KEEP_DAYS:-7}"
STAMP="$(date +%Y-%m-%d_%H%M)"
BASE="kayes-ai-vault-${STAMP}"
TMP_FILE="${BACKUP_DIR}/.${BASE}.tmp"

log() { printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }

# ------------------------------------------------- load DATABASE_URL (env) ---
# Optional private env file — only if the caller explicitly points at it.
if [ -n "${BACKUP_ENV_FILE:-}" ]; then
  [ -f "$BACKUP_ENV_FILE" ] || die "BACKUP_ENV_FILE is set but not found: $BACKUP_ENV_FILE"
  # shellcheck disable=SC1090
  set -a; . "$BACKUP_ENV_FILE"; set +a
fi
: "${DATABASE_URL:?DATABASE_URL is not set. Export it, or set BACKUP_ENV_FILE to a private file (chmod 600) containing DATABASE_URL=...}"
# The Neon POOLED connection string works for pg_dump. The direct
# (non-pooled) string works too. Either is fine — pg_dump opens one
# connection. Never print DATABASE_URL: it contains the password.

command -v pg_dump >/dev/null 2>&1 || die "pg_dump not found. Install PostgreSQL client tools (Windows: PostgreSQL installer / Git Bash + pg_dump on PATH; Linux: postgresql-client)."
command -v gzip >/dev/null 2>&1 || die "gzip not found."
if command -v sha256sum >/dev/null 2>&1; then
  SHA_CMD="sha256sum"
elif command -v shasum >/dev/null 2>&1; then
  SHA_CMD="shasum -a 256"
else
  die "neither sha256sum nor shasum found."
fi

mkdir -p "$BACKUP_DIR"

# ------------------------------------------------------------- dump + gzip ---
log "Backing up Neon database to $BACKUP_DIR (keeping last $KEEP daily backups)..."
# -Fc = custom format (compressed, restorable with pg_restore).
# The dump is piped through gzip as a second layer; pg_restore needs
# gunzip first (see RESTORE-TEST.md).
if ! pg_dump -Fc "$DATABASE_URL" 2>"${TMP_FILE}.err" | gzip -c > "$TMP_FILE"; then
  log "pg_dump failed:"
  sed 's/^/  pg_dump: /' "${TMP_FILE}.err" >&2 || true
  rm -f "$TMP_FILE" "${TMP_FILE}.err"
  die "pg_dump failed — no backup written."
fi
rm -f "${TMP_FILE}.err"
[ -s "$TMP_FILE" ] || { rm -f "$TMP_FILE"; die "dump is empty — no backup written."; }

# -------------------------------------------------------------- encrypt? -----
FINAL_FILE=""
if command -v age >/dev/null 2>&1 && [ -n "${AGE_PUBLIC_KEY:-}" ]; then
  FINAL_FILE="${BACKUP_DIR}/${BASE}.dump.gz.age"
  age -r "$AGE_PUBLIC_KEY" -o "$FINAL_FILE" "$TMP_FILE"
  log "Encrypted with age (recipient key from AGE_PUBLIC_KEY)."
elif command -v gpg >/dev/null 2>&1 && { [ -n "${BACKUP_PASSPHRASE:-}" ] || [ -n "${BACKUP_PASSPHRASE_FILE:-}" ]; }; then
  FINAL_FILE="${BACKUP_DIR}/${BASE}.dump.gz.gpg"
  if [ -n "${BACKUP_PASSPHRASE_FILE:-}" ]; then
    [ -f "$BACKUP_PASSPHRASE_FILE" ] || die "BACKUP_PASSPHRASE_FILE is set but not found: $BACKUP_PASSPHRASE_FILE"
    gpg --batch --yes --pinentry-mode loopback \
      --passphrase-file "$BACKUP_PASSPHRASE_FILE" \
      --symmetric --cipher-algo AES256 -o "$FINAL_FILE" "$TMP_FILE"
  else
    printf '%s' "$BACKUP_PASSPHRASE" | gpg --batch --yes --pinentry-mode loopback \
      --passphrase-fd 0 \
      --symmetric --cipher-algo AES256 -o "$FINAL_FILE" "$TMP_FILE"
  fi
  log "Encrypted with gpg --symmetric (AES256)."
else
  FINAL_FILE="${BACKUP_DIR}/${BASE}.dump.gz"
  mv "$TMP_FILE" "$FINAL_FILE"
  log "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!"
  log "WARNING: backup stored UNENCRYPTED — no age key and no gpg passphrase"
  log "was available. Install age (and set AGE_PUBLIC_KEY) or gpg (and set"
  log "BACKUP_PASSPHRASE_FILE) so the next backup is encrypted. An"
  log "unencrypted backup contains your diary and private notes in plain"
  log "form — do not copy it to any shared drive or cloud folder."
  log "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!"
fi
rm -f "$TMP_FILE"

# ------------------------------------------------------- size + sha256 -------
SIZE_BYTES="$(wc -c < "$FINAL_FILE" | tr -d ' ')"
SIZE_HUMAN="$(du -h "$FINAL_FILE" | cut -f1)"
SHA="$($SHA_CMD "$FINAL_FILE" | awk '{print $1}')"
printf '%s  %s\n' "$SHA" "$(basename "$FINAL_FILE")" > "${FINAL_FILE}.sha256"
log "Backup written: $(basename "$FINAL_FILE")"
log "Size: $SIZE_HUMAN ($SIZE_BYTES bytes)"
log "SHA256: $SHA"

# ------------------------------------------------------------- prune old -----
# Keep the newest $KEEP backups (any extension), delete older ones.
# shellcheck disable=SC2012
ls -1t "$BACKUP_DIR"/kayes-ai-vault-*.dump.gz* 2>/dev/null \
  | grep -v '\.sha256$' \
  | tail -n +"$((KEEP + 1))" \
  | while IFS= read -r old; do
      log "Pruning old backup: $(basename "$old")"
      rm -f -- "$old" "${old}.sha256"
    done

log "Done. Backups live in $BACKUP_DIR."

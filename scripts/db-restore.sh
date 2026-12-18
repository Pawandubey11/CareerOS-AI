#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL must be set}"
: "${BACKUP_FILE:?Set BACKUP_FILE to an existing custom-format pg_dump file}"
if [[ ! -f "$BACKUP_FILE" ]]; then echo "Backup file not found." >&2; exit 1; fi
if [[ "${CONFIRM_DATABASE_RESTORE:-}" != "YES" ]]; then
  echo "Restore replaces objects/data in the DATABASE_URL target. Test against a separate empty database first." >&2
  echo "Set CONFIRM_DATABASE_RESTORE=YES only after verifying the target and backup." >&2
  exit 2
fi
command -v pg_restore >/dev/null 2>&1 || { echo "pg_restore is required (PostgreSQL client tools)." >&2; exit 1; }
pg_restore --clean --if-exists --no-owner --no-acl --dbname "$DATABASE_URL" "$BACKUP_FILE"
echo "Restore completed. Verify application data and run a restore drill."

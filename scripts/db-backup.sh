#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL must be set}"
command -v pg_dump >/dev/null 2>&1 || { echo "pg_dump is required (PostgreSQL client tools)." >&2; exit 1; }
umask 077
mkdir -p backups
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
output="${1:-backups/careeros-${stamp}.dump}"
pg_dump --format=custom --no-owner --no-acl --file "$output" "$DATABASE_URL"
chmod 600 "$output"
echo "Database backup written to $output"

# Database backup and restore

CareerOS includes PostgreSQL custom-format backup/restore scripts. They require PostgreSQL client tools and a valid server-side `DATABASE_URL`.

## Backup

```bash
npm run db:backup
```

Backups are written to `backups/` with restrictive file permissions. Store them outside the application host in encrypted, access-controlled storage and apply a retention policy. Do not commit backups to Git.

## Restore

Restore is destructive to objects/data in the target database. First create a separate empty recovery database, point `DATABASE_URL` at it, and verify the backup file. Then:

```bash
BACKUP_FILE=backups/careeros-YYYYMMDDTHHMMSSZ.dump CONFIRM_DATABASE_RESTORE=YES npm run db:restore
```

After restore, run migrations if required, validate key records, check document object storage separately, and test sign-in/application flows.

## Operational limitations

These scripts are operator-run utilities, not an automated backup service. They do not encrypt files, upload to off-site storage, schedule backups, verify checksums, or back up private object-storage contents. Production use still requires encrypted off-site copies, monitoring, retention, access controls, and regular isolated restore drills.

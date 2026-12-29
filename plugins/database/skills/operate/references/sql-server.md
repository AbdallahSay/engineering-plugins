# SQL Server: backup, restore, upgrade

Sources: [backup and restore](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/back-up-and-restore-of-sql-server-databases), [recovery models](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/recovery-models-sql-server), [CHECKDB](https://learn.microsoft.com/en-us/sql/t-sql/database-console-commands/dbcc-checkdb-transact-sql).

## Recovery model decides what is possible

| Model | Loss after a disaster | Log |
| --- | --- | --- |
| SIMPLE (default on Express) | everything since the last full or differential backup | reused by itself |
| FULL (default on other editions) **with log backups** | since the last log backup; to any minute before | freed only by log backups |
| FULL without log backups | the same as SIMPLE | **grows until the disk is full** |

The last line is the most common fault. `log_reuse_wait_desc` in `sys.databases` says why a log cannot shrink: `LOG_BACKUP`, `ACTIVE_TRANSACTION`, `AVAILABILITY_REPLICA`.

After switching to FULL, or back to it, take a full or differential backup, or the log chain has no start.

## A plan for most systems

- Full weekly or daily, differential between them when the full is long, log every 15 minutes or less, according to the RPO.
- `WITH CHECKSUM, COMPRESSION`. Express cannot compress or encrypt backups.
- To another machine, then to storage where the server's own account cannot delete.
- `COPY_ONLY` for a copy taken for developers, so that differentials keep their base. Mask it.
- [Ola Hallengren's scripts](https://ola.hallengren.com) are widely used for backup, integrity and index jobs. Express has no Agent: use the system scheduler, with an alert.
- System databases as well: logins and jobs live in `master` and `msdb`.
- With TDE or encrypted backups, back up the certificate **and its private key** to another place. Without them the backup cannot be restored anywhere else. Restore on a server that has never seen the database: that is the real test.

```sql
BACKUP DATABASE Shop TO DISK = N'\\backup.example.org\sql\Shop_full.bak' WITH CHECKSUM, COMPRESSION, STATS = 10;
BACKUP LOG Shop TO DISK = N'\\backup.example.org\sql\Shop_1015.trn' WITH CHECKSUM, COMPRESSION;
RESTORE VERIFYONLY FROM DISK = N'\\backup.example.org\sql\Shop_full.bak' WITH CHECKSUM;   -- not a restore test
```

## Restore to a minute, under another name

```sql
RESTORE FILELISTONLY FROM DISK = N'…\Shop_full.bak';
RESTORE DATABASE Shop_check FROM DISK = N'…\Shop_full.bak'
  WITH MOVE 'Shop' TO N'D:\data\Shop_check.mdf', MOVE 'Shop_log' TO N'D:\data\Shop_check.ldf', NORECOVERY;
RESTORE LOG Shop_check FROM DISK = N'…\Shop_1000.trn' WITH NORECOVERY, STOPAT = '2026-05-04T10:07:00';
RESTORE LOG Shop_check FROM DISK = N'…\Shop_1015.trn' WITH NORECOVERY, STOPAT = '2026-05-04T10:07:00';
RESTORE DATABASE Shop_check WITH RECOVERY;
```

- The same STOPAT in every log restore, so that you cannot run past the moment. The time is the server's local time.
- `RECOVERY` ends the chain: one log too few means starting again.
- **Tail log first.** Before restoring over a damaged database, `BACKUP LOG … WITH NO_TRUNCATE, NORECOVERY` saves the last minutes, if the log file survives.
- Restoring under a new name leaves production alone. `REPLACE` overwrites without asking.
- On another server, users lose their logins: `ALTER USER app WITH LOGIN = app;`. Contained users, or the same SID, avoid it.

Count the **download** in the restore time. GitHub had backups every four hours in 2018, and still needed [hours](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/), much of them for moving terabytes back from remote storage. Keep the newest copy near, the others far.

## Integrity

`DBCC CHECKDB` weekly, or on the restored copy, which tests the backup at the same time. `WITH PHYSICAL_ONLY` more often if the full check is too long. An error is an incident: do not detach, do not repair, copy the files, and look for the last clean backup. `REPAIR_ALLOW_DATA_LOSS` deletes what it cannot read, and ignores foreign keys.

## Upgrade

1. The upgrade goes one way: a database opened by a newer version cannot return to the older one. Prefer a new server with backup and restore, or log shipping, over an in-place upgrade: the old server is the way back.
2. Turn on Query Store before, and keep a week of normal work.
3. Upgrade, **keep the old compatibility level**, check the application.
4. Raise the level later, on a quiet day, and compare plans. Force the old plan where one got worse, then fix it properly.
5. Test client drivers: `Encrypt=True` is the default in current ones.
6. Between backup and switch-over, writes to the old server are lost. Stop them, take the last log, restore it, compare counts, and then switch.

Cumulative updates include security fixes. Decide a rhythm, on a test server first.

## Shrinking

`DBCC SHRINKFILE` fragments the indexes, and the file grows again. Use it once, after a large permanent deletion or a log accident. Never on a schedule; `AUTO_SHRINK` stays OFF. Set growth in megabytes, not percent.

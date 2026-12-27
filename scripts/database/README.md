# Database scripts

PostgreSQL scripts for the BookKaro backend. The application does not create or change the
schema (`spring.jpa.hibernate.ddl-auto=none`), so it is managed with these files.

`psql` asks for the password, or reads it from the `PGPASSWORD` environment variable. Add
`-h`, `-p` and `-U` as your server needs. Run the commands from the repository root.

| File | Use it for | Changes data? |
|---|---|---|
| `schema.sql` | Building an empty database | Adds four default settings |
| `upgrade.sql` | Bringing an existing database up to date | Only makes the service fee setting public |
| `optional_data_fixes.sql` | Cleaning up old records, if you choose to | Yes |
| `fix_all_sequences.sql` | "duplicate key" errors after loading rows with explicit ids | Sequences only |
| `FIX_SEQUENCES.ps1` | Runs `fix_all_sequences.sql` on `localhost:5432/bookkarodb` as `postgres` | Sequences only |
| `LOAD_DATABASE.ps1` | Legacy CSV loader, see the warning below | **Erases all data** |

## New database

```powershell
createdb bookkarodb
psql -v ON_ERROR_STOP=1 -d bookkarodb -f scripts/database/schema.sql
```

There is no built-in admin account. Register a normal account in the app, then grant it the
role (use your own email address) and sign in again:

```sql
BEGIN;
UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
DELETE FROM user_roles WHERE user_id = (SELECT id FROM users WHERE email = 'you@example.com');
INSERT INTO user_roles (user_id, role_name) SELECT id, 'ADMIN' FROM users WHERE email = 'you@example.com';
COMMIT;
```

Categories are empty in a new database. Add them as an admin under Content, then Categories,
before vendors create services.

## Existing database

Back it up first.

```powershell
pg_dump -Fc -d bookkarodb -f bookkarodb.backup
psql -v ON_ERROR_STOP=1 -d bookkarodb -f scripts/database/upgrade.sql
# Optional, read the file first
psql -v ON_ERROR_STOP=1 -d bookkarodb -f scripts/database/optional_data_fixes.sql
```

`upgrade.sql` adds `vendor_availabilities.special_note` and the query indexes. It assumes the
other tables and columns already exist.

**Times in older rows.** The application now stores dates and times as India time
(`Asia/Kolkata`); it used to set `hibernate.jdbc.time_zone=UTC`. If your earlier server ran in a
time zone other than UTC, existing timestamps may now read shifted (5 hours 30 minutes if it ran
on India time). Check a few known bookings after upgrading. No script here converts them, because
the right correction depends on how the old server was set up.

## Changing the schema

When an entity changes, update `schema.sql` and add an idempotent statement to `upgrade.sql`.

## LOAD_DATABASE.ps1

Loads CSV files that are not part of this repository. Set `PGPASSWORD` and `CSV_PATH`.

- It **truncates every table** before loading (`$TRUNCATE_BEFORE_LOAD` at the top of the script).
- It replaces every imported user's password with one shared password hash. Do not use it for
  real accounts.
- It was written for an older table layout. Some of its column lists (for example `services`,
  `vendors` and `vendor_availabilities`) do not match `schema.sql`, so those tables will not load
  into a database built from it.

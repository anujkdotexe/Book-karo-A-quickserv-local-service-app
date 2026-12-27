-- Point every id sequence past the largest id in its table. Use after loading rows
-- with explicit ids (CSV import, manual inserts). Safe to run more than once.
--
--   psql -v ON_ERROR_STOP=1 -d <database> -f scripts/database/fix_all_sequences.sql

DO $$
DECLARE
    r record;
BEGIN
    FOR r IN
        SELECT c.table_name, pg_get_serial_sequence(quote_ident(c.table_name), c.column_name) AS seq,
               c.column_name
        FROM information_schema.columns c
        WHERE c.table_schema = current_schema()
          AND pg_get_serial_sequence(quote_ident(c.table_name), c.column_name) IS NOT NULL
    LOOP
        EXECUTE format('SELECT setval(%L, COALESCE(MAX(%I), 0) + 1, false) FROM %I',
                       r.seq, r.column_name, r.table_name);
    END LOOP;
END $$;

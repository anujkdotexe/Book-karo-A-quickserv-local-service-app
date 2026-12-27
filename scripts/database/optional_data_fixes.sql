-- OPTIONAL data cleanup for an existing database. These statements CHANGE records.
-- Nothing here is needed to run the application. Read each one, take a backup,
-- and delete any you do not want before running. Safe to run more than once.
--
--   psql -v ON_ERROR_STOP=1 -d <database> -f scripts/database/optional_data_fixes.sql
--
-- Each UPDATE reports the number of rows it changed.

BEGIN;

-- 1. Mark bookings PAID when their payment succeeded but the booking still says UNPAID
--    (older rows did this). Affects revenue figures and refund eligibility.
UPDATE bookings b SET payment_status = 'PAID'
WHERE b.payment_status = 'UNPAID'
  AND EXISTS (SELECT 1 FROM payments p
              WHERE p.booking_id = b.id AND p.payment_status = 'SUCCESS');

-- 2. Hide services that are not approved but still marked available.
--    Vendors can switch them on again after an admin approves them.
UPDATE services SET is_available = false
WHERE approval_status IS DISTINCT FROM 'APPROVED' AND is_available;

-- 3. Clear the made-up "(555)" support phone. Set a real one in the admin settings.
UPDATE system_settings SET setting_value = ''
WHERE setting_key = 'contact.phone' AND setting_value LIKE '%(555)%';

COMMIT;

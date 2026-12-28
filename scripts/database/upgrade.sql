-- Upgrade an existing BookKaro database. Safe to run more than once.
-- Adds what the current code needs; it does not delete or rewrite your records
-- (apart from making the service fee setting readable by the public site, and moving
-- banner positions out of the link target column).
--
--   psql -v ON_ERROR_STOP=1 -d <database> -f scripts/database/upgrade.sql
--
-- Back up first. Creating an index blocks writes to that table while it builds.

BEGIN;

-- Typo-tolerant search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE vendor_availabilities ADD COLUMN IF NOT EXISTS special_note VARCHAR(500);

CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users (reset_token);
CREATE INDEX IF NOT EXISTS idx_bookings_user_status ON bookings (user_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_vendor_scheduled ON bookings (vendor_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_bookings_status_created ON bookings (status, created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_service_status ON bookings (service_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications (user_id, created_at);

-- Banner position used to be stored in the link target column
ALTER TABLE banners ADD COLUMN IF NOT EXISTS position VARCHAR(20);
UPDATE banners SET position = COALESCE(position, target), target = '_self'
WHERE target NOT IN ('_self', '_blank');

-- Customers see the fee on the cart and service pages, so the setting must be public
UPDATE system_settings SET is_public = true
WHERE setting_key = 'pricing.service_fee' AND is_public IS DISTINCT FROM true;

COMMIT;

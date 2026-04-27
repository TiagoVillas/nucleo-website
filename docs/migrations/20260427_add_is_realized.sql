-- Adds an independent "is_realized" flag so a project can be both
-- available and realized at the same time. Backfills from existing
-- is_available (anything currently marked unavailable becomes realized).

ALTER TABLE projects ADD COLUMN is_realized BOOLEAN NOT NULL DEFAULT false;
UPDATE projects SET is_realized = NOT is_available;

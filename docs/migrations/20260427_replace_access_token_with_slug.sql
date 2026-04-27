-- Replace random access_token with editable slug per client.
-- Backfills existing clients by slugifying their name.

ALTER TABLE clients ADD COLUMN slug TEXT;

UPDATE clients
SET slug = lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'));

ALTER TABLE clients ALTER COLUMN slug SET NOT NULL;
ALTER TABLE clients ADD CONSTRAINT clients_slug_unique UNIQUE (slug);
ALTER TABLE clients ADD CONSTRAINT clients_slug_format CHECK (slug ~ '^[a-z0-9-]+$');

ALTER TABLE clients DROP COLUMN access_token;

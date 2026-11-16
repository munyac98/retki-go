-- +goose Up
ALTER TABLE public.routes ALTER COLUMN owner_id DROP NOT NULL;
ALTER TABLE public.routes ADD COLUMN guest_owner_hash bytea;
ALTER TABLE public.routes ADD CONSTRAINT routes_one_owner CHECK (
 (owner_id IS NOT NULL AND guest_owner_hash IS NULL) OR
 (owner_id IS NULL AND octet_length(guest_owner_hash) = 32 AND guest_owner_hash IS NOT NULL)
);
CREATE UNIQUE INDEX routes_guest_creation_key ON public.routes (guest_owner_hash, creation_key);
CREATE INDEX routes_guest_recent_idx ON public.routes (guest_owner_hash, created_at DESC, id DESC)
 WHERE guest_owner_hash IS NOT NULL AND deleted_at IS NULL;

-- +goose Down
-- Guest routes cannot be assigned an account on rollback. Retain saved work.
SELECT 1;

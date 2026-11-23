-- +goose Up
-- Records recent guest-to-account claims, so a guest save still in flight when
-- its browser signs in lands in the account instead of an unreachable guest row.
CREATE TABLE public.guest_claims (
 guest_owner_hash bytea PRIMARY KEY CHECK (octet_length(guest_owner_hash) = 32),
 user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 claimed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX guest_claims_claimed_at ON public.guest_claims (claimed_at);

-- +goose Down
DROP TABLE public.guest_claims;

-- Up Migration
CREATE TABLE IF NOT EXISTS public.refresh_tokens
(
    token_hash character(64) PRIMARY KEY,
    user_id integer NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    expires_at timestamp with time zone NOT NULL
);

CREATE INDEX IF NOT EXISTS refresh_tokens_user_id_idx ON public.refresh_tokens (user_id);

-- Down Migration
DROP TABLE public.refresh_tokens;

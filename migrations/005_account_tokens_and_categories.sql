-- Up Migration
-- Single-use links sent by email, to reset a password or confirm a new address.
CREATE TABLE public.account_tokens
(
    token_hash character(64) PRIMARY KEY,
    user_id integer NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    purpose character varying(20) NOT NULL CHECK (purpose IN ('password_reset', 'email_change')),
    new_email character varying(150),
    expires_at timestamp with time zone NOT NULL,
    CHECK ((purpose = 'email_change') = (new_email IS NOT NULL))
);
CREATE INDEX account_tokens_user_id_idx ON public.account_tokens (user_id);

ALTER TABLE public.recipe ADD COLUMN category character varying(30);
CREATE INDEX recipe_category_idx ON public.recipe (category);
CREATE INDEX recipe_user_id_idx ON public.recipe (user_id);

-- Down Migration
DROP INDEX public.recipe_user_id_idx;
ALTER TABLE public.recipe DROP COLUMN category;
DROP TABLE public.account_tokens;

-- Up Migration
ALTER TABLE public.recipe
    ALTER COLUMN ingredients TYPE text,
    ADD COLUMN steps text;

-- Down Migration
-- Ingredients that no longer fit are cut off.
ALTER TABLE public.recipe
    DROP COLUMN steps,
    ALTER COLUMN ingredients TYPE character varying(300) USING left(ingredients, 300);

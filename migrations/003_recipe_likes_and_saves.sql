-- Up Migration
CREATE TABLE public.recipe_likes
(
    user_id integer NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    recipe_id integer NOT NULL REFERENCES public.recipe (recipe_id) ON DELETE CASCADE,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, recipe_id)
);
CREATE INDEX recipe_likes_recipe_id_idx ON public.recipe_likes (recipe_id);

CREATE TABLE public.recipe_saves
(
    user_id integer NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    recipe_id integer NOT NULL REFERENCES public.recipe (recipe_id) ON DELETE CASCADE,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, recipe_id)
);
CREATE INDEX recipe_saves_recipe_id_idx ON public.recipe_saves (recipe_id);

-- Copies existing entries. Duplicates and entries of deleted users are dropped.
INSERT INTO public.recipe_likes (user_id, recipe_id)
SELECT users.user_id, recipe.recipe_id
FROM public.recipe
CROSS JOIN LATERAL unnest(recipe.likes) AS entry (user_id)
JOIN public.users ON users.user_id::text = entry.user_id
ON CONFLICT DO NOTHING;

INSERT INTO public.recipe_saves (user_id, recipe_id)
SELECT users.user_id, recipe.recipe_id
FROM public.recipe
CROSS JOIN LATERAL unnest(recipe.save) AS entry (user_id)
JOIN public.users ON users.user_id::text = entry.user_id
ON CONFLICT DO NOTHING;

ALTER TABLE public.recipe DROP COLUMN likes, DROP COLUMN save;

-- Down Migration
ALTER TABLE public.recipe
    ADD COLUMN save character varying[],
    ADD COLUMN likes character varying[] DEFAULT '{}'::character varying[];
UPDATE public.recipe SET likes = ARRAY(SELECT user_id::varchar FROM public.recipe_likes WHERE recipe_likes.recipe_id = recipe.recipe_id ORDER BY created_at, user_id);
UPDATE public.recipe SET save = ARRAY(SELECT user_id::varchar FROM public.recipe_saves WHERE recipe_saves.recipe_id = recipe.recipe_id ORDER BY created_at, user_id);
DROP TABLE public.recipe_likes, public.recipe_saves;

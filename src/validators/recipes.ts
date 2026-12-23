import { z } from "zod";
import { id, text, keepIfBlank } from "./common.ts";

const title = text("Title", 150);
const ingredients = text("Ingredients", 255);

// Forms can only send text, so the frontend sends the links as "{link1,link2}".
const video_link = z.preprocess(
	(value) => {
		if (typeof value !== "string") return value;
		const list = value.trim().replace(/^\{([\s\S]*)\}$/, "$1");
		return list.split(",");
	},
	z.array(z.string().trim(), "Video link must be a list").transform((links) => links.filter(Boolean))
);

export const create = z.object({ title, ingredients, video_link: video_link.optional() });

export const update = z.object({
	recipe_id: id("Recipe id"),
	title: keepIfBlank(title),
	ingredients: keepIfBlank(ingredients),
	video_link: keepIfBlank(video_link),
});

export const byRecipeId = z.object({ recipe_id: id("Recipe id") });
export const byUserId = z.object({ user_id: id("User id") });
export const search = z.object({ title: text("Title", 150) });

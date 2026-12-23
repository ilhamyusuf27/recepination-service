import { z } from "zod";
import { id, text, keepIfBlank } from "./common.ts";

const title = text("Title", 150);
const ingredients = text("Ingredients", 2000);
// Optional, so a blank value clears it.
const steps = z
	.string("Steps must be text")
	.trim()
	.max(10000, "Steps must be at most 10000 characters")
	.transform((value) => value || null)
	.optional();

// Forms can only send text, so the frontend sends the links as "{link1,link2}".
const video_link = z.preprocess(
	(value) => {
		if (typeof value !== "string") return value;
		const list = value.trim().replace(/^\{([\s\S]*)\}$/, "$1");
		return list.split(",");
	},
	z.array(z.string().trim(), "Video link must be a list").transform((links) => links.filter(Boolean))
);

export const create = z.object({ title, ingredients, steps, video_link: video_link.optional() });

export const update = z.object({
	recipe_id: id("Recipe id"),
	title: keepIfBlank(title),
	ingredients: keepIfBlank(ingredients),
	steps,
	video_link: keepIfBlank(video_link),
});

export const byRecipeId = z.object({ recipe_id: id("Recipe id") });
export const byUserId = z.object({ user_id: id("User id") });
export const search = z.object({ title: text("Title", 150) });

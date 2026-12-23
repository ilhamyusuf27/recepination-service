import { z } from "zod";
import { id, text, keepIfBlank, pagination } from "./common.ts";

/** In the order they are shown. To add one, add it here. */
export const CATEGORIES = ["Breakfast", "Appetizer", "Main course", "Side dish", "Soup", "Salad", "Snack", "Dessert", "Drink"] as const;
const category = z.enum(CATEGORIES, `Category must be one of: ${CATEGORIES.join(", ")}`);

const title = text("Title", 150);
const ingredients = text("Ingredients", 2000);
// Optional, so a blank value clears it.
const steps = z
	.string("Steps must be text")
	.trim()
	.max(10000, "Steps must be at most 10000 characters")
	.transform((value) => value || null)
	.optional();

// Optional, so a blank value clears it.
const optionalCategory = z.preprocess((value) => (value === "" ? null : value), category.nullable().optional());

// Forms can only send text, so the frontend sends the links as "{link1,link2}".
const video_link = z.preprocess(
	(value) => {
		if (typeof value !== "string") return value;
		const list = value.trim().replace(/^\{([\s\S]*)\}$/, "$1");
		return list.split(",");
	},
	z.array(z.string().trim(), "Video link must be a list").transform((links) => links.filter(Boolean))
);

export const create = z.object({ title, ingredients, steps, category: optionalCategory, video_link: video_link.optional() });

export const update = z.object({
	recipe_id: id("Recipe id"),
	title: keepIfBlank(title),
	ingredients: keepIfBlank(ingredients),
	steps,
	category: optionalCategory,
	video_link: keepIfBlank(video_link),
});

export const byRecipeId = z.object({ recipe_id: id("Recipe id") });
export const byUserId = z.object({ user_id: id("User id") });
export const byTitle = z.object({ title: text("Title", 150) });

/** Blank filters are ignored, so a search form can send all of its fields. */
export const search = pagination.extend({
	/** Found in the title or the ingredients. */
	q: keepIfBlank(text("Search", 150)),
	/** Separated by commas. A recipe must have all of them. */
	ingredients: z
		.string("Ingredients must be text")
		.max(300, "Ingredients must be at most 300 characters")
		.transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean))
		.optional(),
	category: keepIfBlank(category),
});

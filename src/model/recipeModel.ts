import db from "../database/pool.ts";
import type { Recipe, RecipeWithAuthor } from "../types.ts";

type ReactionTable = "recipe_likes" | "recipe_saves";

// Likes and saves live in their own tables, but the API returns them as arrays of user ids.
const userIds = (table: ReactionTable) => `ARRAY(SELECT user_id::varchar FROM ${table} WHERE ${table}.recipe_id = recipe.recipe_id ORDER BY created_at, user_id)`;
const RECIPE_COLUMNS = `recipe.*, ${userIds("recipe_saves")} AS save, ${userIds("recipe_likes")} AS likes`;
const SELECT_WITH_AUTHOR = `SELECT ${RECIPE_COLUMNS}, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id`;

type RecipeFields = Pick<Recipe, "title" | "ingredients" | "steps" | "category" | "recipe_images" | "video_link">;
/** Without a limit, the whole list is returned. */
type OptionalPage = { page: number; limit?: number | undefined };
type NewRecipe = RecipeFields & { user_id: number };

export const countAll = async () => {
	const { rows } = await db.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM recipe");
	return rows[0]?.total ?? 0;
};

export const getAll = async () => {
	const { rows } = await db.query<RecipeWithAuthor>(`${SELECT_WITH_AUTHOR} ORDER BY recipe_id DESC`);
	return rows;
};

export const getPage = async ({ page, limit }: { page: number; limit: number }) => {
	const { rows } = await db.query<RecipeWithAuthor>(`${SELECT_WITH_AUTHOR} ORDER BY recipe_id LIMIT $1 OFFSET $2`, [limit, (page - 1) * limit]);
	return rows;
};

const pageValues = ({ page, limit }: OptionalPage) => [limit ?? null, limit ? (page - 1) * limit : 0];

export const getPopular = async (page: OptionalPage) => {
	const { rows } = await db.query<RecipeWithAuthor>(
		`${SELECT_WITH_AUTHOR} ORDER BY (SELECT COUNT(*) FROM recipe_likes WHERE recipe_likes.recipe_id = recipe.recipe_id) DESC, recipe_id DESC LIMIT $1 OFFSET $2`,
		pageValues(page)
	);
	return rows;
};

export const getTrending = async (page: OptionalPage) => {
	const { rows } = await db.query<Recipe>(`SELECT ${RECIPE_COLUMNS} FROM recipe ORDER BY recipe_id DESC LIMIT $1 OFFSET $2`, pageValues(page));
	return rows;
};

export const getById = async (recipe_id: number) => {
	const { rows } = await db.query<RecipeWithAuthor>(`${SELECT_WITH_AUTHOR} WHERE recipe_id = $1`, [recipe_id]);
	return rows[0];
};

/** Newest first, with the number of matches on all pages. The condition must only use columns of recipe. */
const getMatching = async (condition: string, values: unknown[], page: OptionalPage) => {
	const [count, { rows }] = await Promise.all([
		db.query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM recipe WHERE ${condition}`, values),
		db.query<RecipeWithAuthor>(`${SELECT_WITH_AUTHOR} WHERE ${condition} ORDER BY recipe_id DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [...values, ...pageValues(page)]),
	]);
	return { total_data: count.rows[0]?.total ?? 0, result: rows };
};

export const getByUserId = (user_id: number, page: OptionalPage) => getMatching("recipe.user_id = $1", [user_id], page);
export const getLikedBy = (user_id: number, page: OptionalPage) => getMatching("recipe.recipe_id IN (SELECT recipe_id FROM recipe_likes WHERE user_id = $1)", [user_id], page);
export const getSavedBy = (user_id: number, page: OptionalPage) => getMatching("recipe.recipe_id IN (SELECT recipe_id FROM recipe_saves WHERE user_id = $1)", [user_id], page);

// Escaped so that % and _ are searched for literally.
const containing = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

interface Filters {
	q?: string | undefined;
	ingredients?: string[] | undefined;
	category?: string | undefined;
}

export const search = ({ q, ingredients = [], category }: Filters, page: OptionalPage) => {
	const conditions = ["true"];
	const values: unknown[] = [];
	const add = (value: string, condition: (parameter: string) => string) => conditions.push(condition(`$${values.push(value)}`));

	if (q) add(containing(q), (text) => `(recipe.title ILIKE ${text} OR recipe.ingredients ILIKE ${text})`);
	for (const ingredient of ingredients) add(containing(ingredient), (text) => `recipe.ingredients ILIKE ${text}`);
	if (category) add(category, (name) => `recipe.category = ${name}`);
	return getMatching(conditions.join(" AND "), values, page);
};

export const searchByTitle = async (title: string) => {
	const { rows } = await db.query<Recipe>(`SELECT ${RECIPE_COLUMNS} FROM recipe WHERE title ILIKE $1`, [containing(title)]);
	return rows;
};

export const getWithComments = async () => {
	const { rows } = await db.query<Pick<Recipe, "recipe_id" | "title" | "ingredients"> & { comment_id: number; comment: string }>(
		`SELECT recipe.recipe_id, recipe.title, recipe.ingredients, comments.comment_id, comments.comment
		FROM recipe INNER JOIN comments ON recipe.recipe_id = comments.recipe_id
		ORDER BY recipe.recipe_id`
	);
	return rows;
};

export const insert = async ({ user_id, title, ingredients, steps, category, recipe_images, video_link }: NewRecipe) => {
	const { rows } = await db.query<Recipe>(`INSERT INTO recipe (user_id, title, ingredients, steps, category, recipe_images, video_link) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${RECIPE_COLUMNS}`, [
		user_id,
		title,
		ingredients,
		steps,
		category,
		recipe_images,
		video_link,
	]);
	return rows[0] as Recipe; // INSERT always returns the row.
};

export const update = async ({ recipe_id, title, ingredients, steps, category, recipe_images, video_link }: RecipeFields & { recipe_id: number }) => {
	await db.query("UPDATE recipe SET title = $1, ingredients = $2, steps = $3, category = $4, recipe_images = $5, video_link = $6 WHERE recipe_id = $7", [title, ingredients, steps, category, recipe_images, video_link, recipe_id]);
};

export const remove = async (recipe_id: number) => {
	await db.query("DELETE FROM recipe WHERE recipe_id = $1", [recipe_id]);
};

// These return false when there was nothing to change.
const addTo = (table: ReactionTable) => async (user_id: number, recipe_id: number) => {
	const { rowCount } = await db.query(`INSERT INTO ${table} (user_id, recipe_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [user_id, recipe_id]);
	return Boolean(rowCount);
};

const removeFrom = (table: ReactionTable) => async (user_id: number, recipe_id: number) => {
	const { rowCount } = await db.query(`DELETE FROM ${table} WHERE user_id = $1 AND recipe_id = $2`, [user_id, recipe_id]);
	return Boolean(rowCount);
};

export const addLike = addTo("recipe_likes");
export const removeLike = removeFrom("recipe_likes");
export const addSave = addTo("recipe_saves");
export const removeSave = removeFrom("recipe_saves");

const db = require("../db");

// Likes and saves live in their own tables, but the API returns them as arrays of user ids.
const userIds = (table) => `ARRAY(SELECT user_id::varchar FROM ${table} WHERE ${table}.recipe_id = recipe.recipe_id ORDER BY created_at, user_id)`;
const RECIPE_COLUMNS = `recipe.*, ${userIds("recipe_saves")} AS save, ${userIds("recipe_likes")} AS likes`;
const SELECT_WITH_AUTHOR = `SELECT ${RECIPE_COLUMNS}, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id`;

const countAll = async () => {
	const { rows } = await db.query("SELECT COUNT(*)::int AS total FROM recipe");
	return rows[0].total;
};

const getAll = async () => {
	const { rows } = await db.query(`${SELECT_WITH_AUTHOR} ORDER BY recipe_id DESC`);
	return rows;
};

const getPage = async ({ page, limit }) => {
	const { rows } = await db.query(`${SELECT_WITH_AUTHOR} ORDER BY recipe_id LIMIT $1 OFFSET $2`, [limit, (page - 1) * limit]);
	return rows;
};

const getPopular = async () => {
	const { rows } = await db.query(
		`${SELECT_WITH_AUTHOR} ORDER BY (SELECT COUNT(*) FROM recipe_likes WHERE recipe_likes.recipe_id = recipe.recipe_id) DESC, recipe_id DESC`
	);
	return rows;
};

const getTrending = async () => {
	const { rows } = await db.query(`SELECT ${RECIPE_COLUMNS} FROM recipe ORDER BY recipe_id DESC`);
	return rows;
};

const getById = async (recipe_id) => {
	const { rows } = await db.query(`${SELECT_WITH_AUTHOR} WHERE recipe_id = $1`, [recipe_id]);
	return rows[0];
};

const getByUserId = async (user_id) => {
	const { rows } = await db.query(`${SELECT_WITH_AUTHOR} WHERE recipe.user_id = $1 ORDER BY recipe_id DESC`, [user_id]);
	return rows;
};

const getLikedBy = async (user_id) => {
	const { rows } = await db.query(`${SELECT_WITH_AUTHOR} WHERE recipe_id IN (SELECT recipe_id FROM recipe_likes WHERE user_id = $1) ORDER BY recipe_id DESC`, [user_id]);
	return rows;
};

const getSavedBy = async (user_id) => {
	const { rows } = await db.query(`${SELECT_WITH_AUTHOR} WHERE recipe_id IN (SELECT recipe_id FROM recipe_saves WHERE user_id = $1) ORDER BY recipe_id DESC`, [user_id]);
	return rows;
};

const searchByTitle = async (title) => {
	// Escaped so that % and _ are searched for literally.
	const pattern = `%${title.toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;
	const { rows } = await db.query(`SELECT ${RECIPE_COLUMNS} FROM recipe WHERE LOWER(title) LIKE $1`, [pattern]);
	return rows;
};

const getWithComments = async () => {
	const { rows } = await db.query(
		`SELECT recipe.recipe_id, recipe.title, recipe.ingredients, comments.comment_id, comments.comment
		FROM recipe INNER JOIN comments ON recipe.recipe_id = comments.recipe_id
		ORDER BY recipe.recipe_id`
	);
	return rows;
};

const insert = async ({ user_id, title, ingredients, recipe_images, video_link }) => {
	const { rows } = await db.query(`INSERT INTO recipe (user_id, title, ingredients, recipe_images, video_link) VALUES ($1, $2, $3, $4, $5) RETURNING ${RECIPE_COLUMNS}`, [
		user_id,
		title,
		ingredients,
		recipe_images,
		video_link,
	]);
	return rows[0];
};

const update = async ({ recipe_id, title, ingredients, recipe_images, video_link }) => {
	await db.query("UPDATE recipe SET title = $1, ingredients = $2, recipe_images = $3, video_link = $4 WHERE recipe_id = $5", [title, ingredients, recipe_images, video_link, recipe_id]);
};

const remove = async (recipe_id) => {
	await db.query("DELETE FROM recipe WHERE recipe_id = $1", [recipe_id]);
};

// These return false when there was nothing to change.
const addTo = (table) => async (user_id, recipe_id) => {
	const { rowCount } = await db.query(`INSERT INTO ${table} (user_id, recipe_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [user_id, recipe_id]);
	return rowCount > 0;
};

const removeFrom = (table) => async (user_id, recipe_id) => {
	const { rowCount } = await db.query(`DELETE FROM ${table} WHERE user_id = $1 AND recipe_id = $2`, [user_id, recipe_id]);
	return rowCount > 0;
};

module.exports = {
	countAll,
	getAll,
	getPage,
	getPopular,
	getTrending,
	getById,
	getByUserId,
	getLikedBy,
	getSavedBy,
	searchByTitle,
	getWithComments,
	insert,
	update,
	remove,
	addLike: addTo("recipe_likes"),
	removeLike: removeFrom("recipe_likes"),
	addSave: addTo("recipe_saves"),
	removeSave: removeFrom("recipe_saves"),
};

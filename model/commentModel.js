const db = require("../db");

const getAll = async () => {
	const { rows } = await db.query("SELECT * FROM comments ORDER BY comment_id");
	return rows;
};

const getById = async (comment_id) => {
	const { rows } = await db.query("SELECT * FROM comments WHERE comment_id = $1", [comment_id]);
	return rows[0];
};

const getByRecipeId = async (recipe_id) => {
	const { rows } = await db.query(
		`SELECT comments.*, users.name AS author, users.photo_profil AS avatar
		FROM comments LEFT JOIN users ON comments.user_id = users.user_id
		WHERE comments.recipe_id = $1
		ORDER BY created_at DESC, comment_id DESC`,
		[recipe_id]
	);
	return rows;
};

const insert = async ({ recipe_id, user_id, comment }) => {
	await db.query("INSERT INTO comments (recipe_id, user_id, comment) VALUES ($1, $2, $3)", [recipe_id, user_id, comment]);
};

const update = async (comment_id, comment) => {
	await db.query("UPDATE comments SET comment = $1, updated_at = now() WHERE comment_id = $2", [comment, comment_id]);
};

const remove = async (comment_id) => {
	await db.query("DELETE FROM comments WHERE comment_id = $1", [comment_id]);
};

module.exports = { getAll, getById, getByRecipeId, insert, update, remove };

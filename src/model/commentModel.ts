import db from "../database/pool.ts";
import type { Comment, CommentWithAuthor } from "../types.ts";

export const getAll = async () => {
	const { rows } = await db.query<Comment>("SELECT * FROM comments ORDER BY comment_id");
	return rows;
};

export const getById = async (comment_id: number) => {
	const { rows } = await db.query<Comment>("SELECT * FROM comments WHERE comment_id = $1", [comment_id]);
	return rows[0];
};

export const getByRecipeId = async (recipe_id: number) => {
	const { rows } = await db.query<CommentWithAuthor>(
		`SELECT comments.*, users.name AS author, users.photo_profil AS avatar
		FROM comments LEFT JOIN users ON comments.user_id = users.user_id
		WHERE comments.recipe_id = $1
		ORDER BY created_at DESC, comment_id DESC`,
		[recipe_id]
	);
	return rows;
};

export const insert = async ({ recipe_id, user_id, comment }: { recipe_id: number; user_id: number; comment: string }) => {
	await db.query("INSERT INTO comments (recipe_id, user_id, comment) VALUES ($1, $2, $3)", [recipe_id, user_id, comment]);
};

export const update = async (comment_id: number, comment: string) => {
	await db.query("UPDATE comments SET comment = $1, updated_at = now() WHERE comment_id = $2", [comment, comment_id]);
};

export const remove = async (comment_id: number) => {
	await db.query("DELETE FROM comments WHERE comment_id = $1", [comment_id]);
};

const db = require("../db");

// Never return password or email_token to clients.
const PUBLIC_COLUMNS = "user_id, name, photo_profil";
const OWN_COLUMNS = "user_id, name, phone_number, email, photo_profil, isverified, role";

const countAll = async () => {
	const { rows } = await db.query("SELECT COUNT(*)::int AS total FROM users");
	return rows[0].total;
};

const getPage = async ({ page, limit }) => {
	const { rows } = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY user_id LIMIT $1 OFFSET $2`, [limit, (page - 1) * limit]);
	return rows;
};

const getPublicById = async (user_id) => {
	const { rows } = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE user_id = $1`, [user_id]);
	return rows[0];
};

// Full rows, for internal use only.
const getById = async (user_id) => {
	const { rows } = await db.query("SELECT * FROM users WHERE user_id = $1", [user_id]);
	return rows[0];
};

const getByEmail = async (email) => {
	const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email]);
	return rows[0];
};

const isAdmin = async (user_id) => {
	const { rows } = await db.query("SELECT role FROM users WHERE user_id = $1", [user_id]);
	return rows[0]?.role === "admin";
};

const insert = async ({ name, phone_number, email, password, email_token }) => {
	const { rows } = await db.query(`INSERT INTO users (name, phone_number, email, password, email_token) VALUES ($1, $2, $3, $4, $5) RETURNING ${OWN_COLUMNS}`, [
		name,
		phone_number,
		email,
		password,
		email_token,
	]);
	return rows[0];
};

const update = async ({ user_id, name, phone_number, email, photo_profil }) => {
	await db.query("UPDATE users SET name = $1, phone_number = $2, email = $3, photo_profil = $4 WHERE user_id = $5", [name, phone_number, email, photo_profil, user_id]);
};

const updatePhoto = async (user_id, photo_profil) => {
	const { rowCount } = await db.query("UPDATE users SET photo_profil = $1 WHERE user_id = $2", [photo_profil, user_id]);
	return rowCount > 0;
};

const updatePassword = async (user_id, password) => {
	await db.query("UPDATE users SET password = $1 WHERE user_id = $2", [password, user_id]);
};

/** Activates the account the token belongs to. Returns undefined for an unknown or used token. */
const verifyEmail = async (email_token) => {
	const { rows } = await db.query(`UPDATE users SET email_token = NULL, isverified = true WHERE email_token = $1 RETURNING ${OWN_COLUMNS}`, [email_token]);
	return rows[0];
};

const remove = async (user_id) => {
	const { rowCount } = await db.query("DELETE FROM users WHERE user_id = $1", [user_id]);
	return rowCount > 0;
};

module.exports = { countAll, getPage, getPublicById, getById, getByEmail, isAdmin, insert, update, updatePhoto, updatePassword, verifyEmail, remove };

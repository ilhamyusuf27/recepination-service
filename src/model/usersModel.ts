import db from "../database/pool.ts";
import type { OwnUser, PublicUser, UserRow } from "../types.ts";

// Never return password or email_token to clients.
const PUBLIC_COLUMNS = "user_id, name, photo_profil";
const OWN_COLUMNS = "user_id, name, phone_number, email, photo_profil, isverified, role";

type NewUser = Pick<UserRow, "name" | "phone_number" | "email" | "password"> & { email_token: string };

export const countAll = async () => {
	const { rows } = await db.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM users");
	return rows[0]?.total ?? 0;
};

export const getPage = async ({ page, limit }: { page: number; limit: number }) => {
	const { rows } = await db.query<PublicUser>(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY user_id LIMIT $1 OFFSET $2`, [limit, (page - 1) * limit]);
	return rows;
};

export const getPublicById = async (user_id: number) => {
	const { rows } = await db.query<PublicUser>(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE user_id = $1`, [user_id]);
	return rows[0];
};

export const getOwnById = async (user_id: number) => {
	const { rows } = await db.query<OwnUser>(`SELECT ${OWN_COLUMNS} FROM users WHERE user_id = $1`, [user_id]);
	return rows[0];
};

// Full rows, for internal use only.
export const getById = async (user_id: number) => {
	const { rows } = await db.query<UserRow>("SELECT * FROM users WHERE user_id = $1", [user_id]);
	return rows[0];
};

export const getByEmail = async (email: string) => {
	const { rows } = await db.query<UserRow>("SELECT * FROM users WHERE email = $1", [email]);
	return rows[0];
};

export const isAdmin = async (user_id: number) => {
	const { rows } = await db.query<{ role: string }>("SELECT role FROM users WHERE user_id = $1", [user_id]);
	return rows[0]?.role === "admin";
};

export const insert = async ({ name, phone_number, email, password, email_token }: NewUser) => {
	const { rows } = await db.query<OwnUser>(`INSERT INTO users (name, phone_number, email, password, email_token) VALUES ($1, $2, $3, $4, $5) RETURNING ${OWN_COLUMNS}`, [
		name,
		phone_number,
		email,
		password,
		email_token,
	]);
	return rows[0] as OwnUser; // INSERT always returns the row.
};

export const update = async ({ user_id, name, phone_number, email, photo_profil }: Omit<OwnUser, "isverified" | "role">) => {
	await db.query("UPDATE users SET name = $1, phone_number = $2, email = $3, photo_profil = $4 WHERE user_id = $5", [name, phone_number, email, photo_profil, user_id]);
};

export const updatePhoto = async (user_id: number, photo_profil: string) => {
	const { rowCount } = await db.query("UPDATE users SET photo_profil = $1 WHERE user_id = $2", [photo_profil, user_id]);
	return Boolean(rowCount);
};

export const updatePassword = async (user_id: number, password: string) => {
	await db.query("UPDATE users SET password = $1 WHERE user_id = $2", [password, user_id]);
};

/** Activates the account the token belongs to. Returns undefined for an unknown or used token. */
export const verifyEmail = async (email_token: string) => {
	const { rows } = await db.query<OwnUser>(`UPDATE users SET email_token = NULL, isverified = true WHERE email_token = $1 RETURNING ${OWN_COLUMNS}`, [email_token]);
	return rows[0];
};

export const remove = async (user_id: number) => {
	const { rowCount } = await db.query("DELETE FROM users WHERE user_id = $1", [user_id]);
	return Boolean(rowCount);
};

import crypto from "node:crypto";
import db from "../database/pool.ts";

const LIFETIME_DAYS = 30;

// Only the hash is stored, so a leaked table cannot be used to log in.
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export const createToken = async (user_id: number) => {
	const token = crypto.randomBytes(48).toString("hex");
	await db.query("DELETE FROM refresh_tokens WHERE user_id = $1 AND expires_at <= now()", [user_id]);
	await db.query("INSERT INTO refresh_tokens (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [hashToken(token), user_id, LIFETIME_DAYS]);
	return token;
};

/** Returns the token's user id, or undefined if invalid. Deletes the token as it is read, so each one works only once. */
export const consumeToken = async (token: string) => {
	const { rows } = await db.query<{ user_id: number }>("DELETE FROM refresh_tokens WHERE token_hash = $1 AND expires_at > now() RETURNING user_id", [hashToken(token)]);
	return rows[0]?.user_id;
};

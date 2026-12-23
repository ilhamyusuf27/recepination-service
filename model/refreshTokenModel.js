const crypto = require("crypto");
const db = require("../db");

const LIFETIME_DAYS = 30;

// Only the hash is stored, so a leaked table cannot be used to log in.
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const createToken = async (user_id) => {
	const token = crypto.randomBytes(48).toString("hex");
	await db.query("DELETE FROM refresh_tokens WHERE user_id = $1 AND expires_at <= now()", [user_id]);
	await db.query("INSERT INTO refresh_tokens (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [hashToken(token), user_id, LIFETIME_DAYS]);
	return token;
};

/** Returns the token's user id, or undefined if invalid. Deletes the token as it is read, so each one works only once. */
const consumeToken = async (token) => {
	const { rows } = await db.query("DELETE FROM refresh_tokens WHERE token_hash = $1 AND expires_at > now() RETURNING user_id", [hashToken(token)]);
	return rows[0]?.user_id;
};

module.exports = { createToken, consumeToken };

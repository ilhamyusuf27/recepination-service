import crypto from "node:crypto";
import db from "../database/pool.ts";

const LIFETIME_HOURS = { password_reset: 1, email_change: 24 };

// Only the hash is stored, so a leaked table cannot be used to take over accounts.
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

const createToken = async (user_id: number, purpose: keyof typeof LIFETIME_HOURS, new_email: string | null) => {
	const token = crypto.randomBytes(48).toString("hex");
	await db.query("DELETE FROM account_tokens WHERE user_id = $1 AND (purpose = $2 OR expires_at <= now())", [user_id, purpose]);
	await db.query("INSERT INTO account_tokens (token_hash, user_id, purpose, new_email, expires_at) VALUES ($1, $2, $3, $4, now() + make_interval(hours => $5))", [
		hashToken(token),
		user_id,
		purpose,
		new_email,
		LIFETIME_HOURS[purpose],
	]);
	return token;
};

/** Replaces any earlier reset link of the user. */
export const createPasswordReset = (user_id: number) => createToken(user_id, "password_reset", null);
/** Replaces any earlier email change of the user. */
export const createEmailChange = (user_id: number, new_email: string) => createToken(user_id, "email_change", new_email);

// Both statements below use up the token and apply the change in one step. The user's other links are
// deleted too, because they were sent to an address or for a password that no longer counts.
const USE_TOKEN = `WITH used AS (
	DELETE FROM account_tokens
	WHERE user_id = (SELECT user_id FROM account_tokens WHERE token_hash = $1 AND purpose = $2 AND expires_at > now())
	RETURNING token_hash, user_id, new_email
)`;

/** Sets the password and ends all sessions. Returns false for an invalid token. */
export const resetPassword = async (token: string, password: string) => {
	const { rows } = await db.query(
		`${USE_TOKEN}, ended AS (DELETE FROM refresh_tokens WHERE user_id IN (SELECT user_id FROM used))
		-- The link proves that the user owns the address.
		UPDATE users SET password = $3, isverified = true, email_token = NULL
		FROM used WHERE users.user_id = used.user_id AND used.token_hash = $1
		RETURNING users.user_id`,
		[hashToken(token), "password_reset", password]
	);
	return rows.length > 0;
};

/** Switches to the new address. Returns false for an invalid token. */
export const confirmEmailChange = async (token: string) => {
	const { rows } = await db.query(
		`${USE_TOKEN}
		UPDATE users SET email = used.new_email, isverified = true, email_token = NULL
		FROM used WHERE users.user_id = used.user_id AND used.token_hash = $1
		RETURNING users.user_id`,
		[hashToken(token), "email_change"]
	);
	return rows.length > 0;
};

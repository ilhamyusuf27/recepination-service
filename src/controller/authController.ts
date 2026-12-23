import crypto from "node:crypto";
import bcrypt from "bcrypt";
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env.ts";
import logger from "../config/logger.ts";
import { hasCode, UNIQUE_VIOLATION } from "../database/errors.ts";
import { getBearerToken } from "../middleware/authenticate.ts";
import sendMail from "../middleware/nodeMailer.ts";
import * as refreshTokenModel from "../model/refreshTokenModel.ts";
import * as userModel from "../model/usersModel.ts";
import type { OwnUser, UserRow } from "../types.ts";
import HttpError from "../utils/HttpError.ts";
import { parse } from "../validators/common.ts";
import * as schemas from "../validators/users.ts";

const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = "$2b$12$WOvmitDiW3UXXzZpCDwb/.nPmjLZtXNspcd7UbSedinNPS3hmGqFu";

const signAccessToken = ({ user_id, name, email }: Pick<UserRow, "user_id" | "name" | "email">) => jwt.sign({ user_id, name, email_user: email }, env.SECRET_KEY, { expiresIn: "30m" });

export const login: RequestHandler = async (req, res) => {
	const { email, password } = parse(schemas.login, req.body);
	const user = await userModel.getByEmail(email);

	const passwordMatches = await bcrypt.compare(password, user?.password || DUMMY_HASH);
	if (!user || !passwordMatches) {
		throw new HttpError(401, "Wrong email or password");
	}
	if (!user.isverified) {
		throw new HttpError(401, "Please verify your email first");
	}

	// Older accounts were hashed at another cost.
	if (bcrypt.getRounds(user.password) !== BCRYPT_COST) {
		await userModel.updatePassword(user.user_id, await bcrypt.hash(password, BCRYPT_COST));
	}

	res.json({
		message: "Logged in successfully",
		token: signAccessToken(user),
		refresh_token: await refreshTokenModel.createToken(user.user_id),
		data: {
			user_id: user.user_id,
			name: user.name,
			email_user: user.email,
			photo_profil: user.photo_profil,
		},
	});
};

export const insertNewUser: RequestHandler = async (req, res) => {
	const { name, phone_number, email, password, redirect_to } = parse(schemas.registration, req.body);
	const email_token = crypto.randomBytes(65).toString("hex");
	const hash = await bcrypt.hash(password, BCRYPT_COST);

	let user: OwnUser;
	try {
		user = await userModel.insert({ name, phone_number, email, password: hash, email_token });
	} catch (error) {
		if (hasCode(error, UNIQUE_VIOLATION)) {
			throw new HttpError(409, "Email is already in use");
		}
		throw error;
	}

	// Not awaited: a slow mail server should not delay the response.
	sendMail({ name, email, email_token, redirect_to }).catch((error: unknown) => logger.error({ err: error, user_id: user.user_id }, "Verification email failed"));

	res.json({
		message: "Account created. Please check your email to verify it",
		result: user,
	});
};

export const verifiedEmail: RequestHandler = async (req, res) => {
	const { token, redirect_to } = parse(schemas.verifyEmail, req.query);
	const user = await userModel.verifyEmail(token);
	if (redirect_to) {
		res.redirect(303, `${redirect_to}/login?verified=${Boolean(user)}`);
		return;
	}
	if (!user) {
		throw new HttpError(400, "Token is invalid");
	}
	res.json({ message: "Email verified successfully", result: user });
};

// Expects the refresh token from login as the bearer token, and replaces it with a new one.
export const refreshToken: RequestHandler = async (req, res) => {
	const user_id = await refreshTokenModel.consumeToken(getBearerToken(req));
	const user = user_id && (await userModel.getById(user_id));
	if (!user) {
		throw new HttpError(401, "Refresh token is invalid or expired");
	}
	res.set("Cache-Control", "no-store");
	res.json({ token: signAccessToken(user), refresh_token: await refreshTokenModel.createToken(user.user_id) });
};

export const logout: RequestHandler = async (req, res) => {
	await refreshTokenModel.consumeToken(getBearerToken(req));
	res.json({ message: "Logged out successfully" });
};

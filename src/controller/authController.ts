import crypto from "node:crypto";
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env.ts";
import { hasCode, UNIQUE_VIOLATION } from "../database/errors.ts";
import { getBearerToken } from "../middleware/authenticate.ts";
import { sendPasswordReset, sendVerification } from "../middleware/nodeMailer.ts";
import * as accountTokenModel from "../model/accountTokenModel.ts";
import * as refreshTokenModel from "../model/refreshTokenModel.ts";
import * as userModel from "../model/usersModel.ts";
import type { OwnUser, UserRow } from "../types.ts";
import { isDemo } from "../utils/demo.ts";
import HttpError from "../utils/HttpError.ts";
import { checkPassword, hashPassword, needsRehash } from "../utils/passwords.ts";
import { parse } from "../validators/common.ts";
import * as schemas from "../validators/users.ts";

const createEmailToken = () => crypto.randomBytes(65).toString("hex");

const signAccessToken = ({ user_id, name, email }: Pick<UserRow, "user_id" | "name" | "email">) => jwt.sign({ user_id, name, email_user: email }, env.SECRET_KEY, { expiresIn: "30m" });

/** The tokens a client needs to stay logged in. */
export const createSession = async (user: Pick<UserRow, "user_id" | "name" | "email">) => ({
	token: signAccessToken(user),
	refresh_token: await refreshTokenModel.createToken(user.user_id),
});

export const login: RequestHandler = async (req, res) => {
	const { email, password } = parse(schemas.login, req.body);
	const user = await userModel.getByEmail(email);

	const passwordMatches = await checkPassword(password, user?.password);
	if (!user || !passwordMatches) {
		throw new HttpError(401, "Wrong email or password");
	}
	if (!user.isverified) {
		throw new HttpError(401, "Please verify your email first");
	}

	if (needsRehash(user.password)) {
		await userModel.updatePassword(user.user_id, await hashPassword(password));
	}

	res.json({
		message: "Logged in successfully",
		...(await createSession(user)),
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
	const email_token = createEmailToken();
	const hash = await hashPassword(password);

	let user: OwnUser;
	try {
		user = await userModel.insert({ name, phone_number, email, password: hash, email_token });
	} catch (error) {
		if (hasCode(error, UNIQUE_VIOLATION)) {
			throw new HttpError(409, "Email is already in use");
		}
		throw error;
	}

	sendVerification({ name, email, token: email_token, redirect_to });

	res.json({
		message: "Account created. Please check your email to verify it",
		result: user,
	});
};

// These two answer the same for every address, so they do not reveal who has an account.
export const resendVerification: RequestHandler = async (req, res) => {
	const { email, redirect_to } = parse(schemas.resendVerification, req.body);
	const user = await userModel.getUnverified(email, createEmailToken());
	if (user) {
		sendVerification({ name: user.name, email, token: user.email_token, redirect_to });
	}
	res.json({ message: "If this account still needs to be verified, we have sent a new link. Please check your email" });
};

export const forgotPassword: RequestHandler = async (req, res) => {
	const { email, redirect_to } = parse(schemas.forgotPassword, req.body);
	const user = await userModel.getByEmail(email);
	// Everyone shares the demo account's password, so it stays the same.
	if (user && !isDemo(user)) {
		sendPasswordReset({ name: user.name, email, token: await accountTokenModel.createPasswordReset(user.user_id), redirect_to });
	}
	res.json({ message: "If this email has an account, we have sent a link to reset the password. Please check your email" });
};

export const resetPassword: RequestHandler = async (req, res) => {
	const { token, password } = parse(schemas.resetPassword, req.body);
	if (!(await accountTokenModel.resetPassword(token, await hashPassword(password)))) {
		throw new HttpError(400, "This link is invalid or has expired, please request a new one");
	}
	res.json({ message: "Password changed successfully. You can log in now" });
};

export const verifiedEmail: RequestHandler = async (req, res) => {
	const { token, redirect_to } = parse(schemas.emailLink, req.query);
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
	res.json(await createSession(user));
};

export const logout: RequestHandler = async (req, res) => {
	await refreshTokenModel.consumeToken(getBearerToken(req));
	res.json({ message: "Logged out successfully" });
};

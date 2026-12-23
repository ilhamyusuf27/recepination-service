import type { Request, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import env from "../config/env.ts";
import * as userModel from "../model/usersModel.ts";
import type { AuthUser } from "../types.ts";
import HttpError from "../utils/HttpError.ts";

const tokenPayload = z.object({ user_id: z.int(), name: z.string(), email_user: z.string() });

export const getBearerToken = (req: Request) => {
	const [scheme, token] = (req.headers.authorization ?? "").split(" ");
	if (scheme?.toLowerCase() !== "bearer" || !token) {
		throw new HttpError(401, "Please log in first");
	}
	return token;
};

export const authenticationToken: RequestHandler = (req, res, next) => {
	const token = getBearerToken(req);
	try {
		req.user = tokenPayload.parse(jwt.verify(token, env.SECRET_KEY, { algorithms: ["HS256"] }));
	} catch (error) {
		throw new HttpError(401, error instanceof jwt.TokenExpiredError ? "Your session has expired, please log in again" : "Token is invalid");
	}
	next();
};

/** The signed-in user. Only for routes behind authenticationToken. */
export const getUser = (req: Request): AuthUser => {
	if (!req.user) {
		throw new HttpError(401, "Please log in first");
	}
	return req.user;
};

// The role is read from the database, so a demotion applies at once.
export const requireAdmin: RequestHandler = async (req, res, next) => {
	if (!(await userModel.isAdmin(getUser(req).user_id))) {
		throw new HttpError(403, "Only admins are allowed to do this");
	}
	next();
};

/** Throws unless the row belongs to the user or the user is an admin. */
export const assertCanModify = async (user: AuthUser, row: { user_id: number | null }, message: string) => {
	if (row.user_id !== user.user_id && !(await userModel.isAdmin(user.user_id))) {
		throw new HttpError(403, message);
	}
};

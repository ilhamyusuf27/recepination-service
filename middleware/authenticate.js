const jwt = require("jsonwebtoken");
const env = require("../config/env");
const userModel = require("../model/usersModel");
const HttpError = require("../utils/HttpError");

const getBearerToken = (req) => {
	const [scheme, token] = (req.headers.authorization || "").split(" ");
	if (scheme.toLowerCase() !== "bearer" || !token) {
		throw new HttpError(401, "Please log in first");
	}
	return token;
};

const authenticationToken = (req, res, next) => {
	const token = getBearerToken(req);
	try {
		req.user = jwt.verify(token, env.SECRET_KEY, { algorithms: ["HS256"] });
	} catch (error) {
		throw new HttpError(401, error.name === "TokenExpiredError" ? "Your session has expired, please log in again" : "Token is invalid");
	}
	next();
};

// The role is read from the database, so a demotion applies at once.
const requireAdmin = async (req, res, next) => {
	if (!(await userModel.isAdmin(req.user.user_id))) {
		throw new HttpError(403, "Only admins are allowed to do this");
	}
	next();
};

/** Throws unless the row belongs to the user or the user is an admin. */
const assertCanModify = async (user, row, message) => {
	if (row.user_id !== user.user_id && !(await userModel.isAdmin(user.user_id))) {
		throw new HttpError(403, message);
	}
};

module.exports = { authenticationToken, requireAdmin, assertCanModify, getBearerToken };

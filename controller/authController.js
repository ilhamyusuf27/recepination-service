const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const logger = require("../config/logger");
const { getBearerToken } = require("../middleware/authenticate");
const sendMail = require("../middleware/nodeMailer");
const refreshTokenModel = require("../model/refreshTokenModel");
const userModel = require("../model/usersModel");
const HttpError = require("../utils/HttpError");

const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = "$2b$12$WOvmitDiW3UXXzZpCDwb/.nPmjLZtXNspcd7UbSedinNPS3hmGqFu";
const UNIQUE_VIOLATION = "23505";

const signAccessToken = ({ user_id, name, email }) => jwt.sign({ user_id, name, email_user: email }, env.SECRET_KEY, { expiresIn: "30m" });

const login = async (req, res) => {
	const { email, password } = req.valid.body;
	const user = await userModel.getByEmail(email);

	const passwordMatches = await bcrypt.compare(password, user?.password || DUMMY_HASH);
	if (!user || !passwordMatches) {
		throw new HttpError(401, "Wrong email or password!");
	}
	if (!user.isverified) {
		throw new HttpError(401, "Please verified your email first!");
	}

	// Older accounts were hashed at another cost.
	if (bcrypt.getRounds(user.password) !== BCRYPT_COST) {
		await userModel.updatePassword(user.user_id, await bcrypt.hash(password, BCRYPT_COST));
	}

	res.json({
		message: "Login successfully",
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

const insertNewUser = async (req, res) => {
	const { name, phone_number, email, password } = req.valid.body;
	const email_token = crypto.randomBytes(65).toString("hex");
	const hash = await bcrypt.hash(password, BCRYPT_COST);

	let user;
	try {
		user = await userModel.insert({ name, phone_number, email, password: hash, email_token });
	} catch (error) {
		if (error.code === UNIQUE_VIOLATION) {
			throw new HttpError(409, "Email already exist");
		}
		throw error;
	}

	// Not awaited: a slow mail server should not delay the response.
	sendMail({ name, email, email_token }).catch((error) => logger.error({ err: error, user_id: user.user_id }, "Verification email failed"));

	res.json({
		message: "Data added successfully. Verification email is sent to your email!!!",
		result: user,
	});
};

const verifiedEmail = async (req, res) => {
	const user = await userModel.verifyEmail(req.valid.query.token);
	if (!user) {
		throw new HttpError(400, "Token is invalid");
	}
	res.json({ message: "Email has been successfully verified!", result: user });
};

// Expects the refresh token from login as the bearer token, and replaces it with a new one.
const refreshToken = async (req, res) => {
	const user_id = await refreshTokenModel.consumeToken(getBearerToken(req));
	if (!user_id) {
		throw new HttpError(401, "Refresh token is invalid or expired");
	}
	const user = await userModel.getById(user_id);
	res.set("Cache-Control", "no-store");
	res.json({ token: signAccessToken(user), refresh_token: await refreshTokenModel.createToken(user_id) });
};

const logout = async (req, res) => {
	await refreshTokenModel.consumeToken(getBearerToken(req));
	res.json({ message: "Logout successfully" });
};

module.exports = { login, insertNewUser, verifiedEmail, refreshToken, logout };

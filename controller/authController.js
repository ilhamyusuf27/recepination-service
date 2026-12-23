require("dotenv").config();
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const userModel = require("../model/usersModel");
const refreshTokenModel = require("../model/refreshTokenModel");
const { getBearerToken } = require("../middleware/authenticate");

const sendMail = require("../middleware/nodeMailer");

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = "$2b$15$wRa0fmI/BuseXMUOmiBRNusS5zzwyHF2I4zXZ9yEoud/TyJaEAtsG";

const signAccessToken = ({ user_id, name, email }) => jwt.sign({ user_id, name, email_user: email }, process.env.SECRET_KEY, { expiresIn: "30m" });

const login = async (req, res) => {
	try {
		const { email, password } = req.body;
		const getDataByEmail = await userModel.getDataByEmail(email);
		const user = getDataByEmail.rows[0];

		const checkPassword = await bcrypt.compare(password, user?.password || DUMMY_HASH);
		if (!user || !checkPassword) {
			return res.status(401).json({ message: "Wrong email or password!" });
		}

		if (!user.isverified) {
			return res.status(401).json({ message: "Please verified your email first!" });
		}

		const refresh_token = await refreshTokenModel.createToken(user.user_id);
		res.status(200).json({
			message: "Login successfully",
			token: signAccessToken(user),
			refresh_token,
			data: {
				user_id: user.user_id,
				name: user.name,
				email_user: user.email,
				photo_profil: user.photo_profil,
			},
		});
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

const insertNewUser = async (req, res) => {
	try {
		const { name, phone_number, email, password, rePassword } = req.body;
		const passwordValidation = password === rePassword;
		if (password.length < 8) {
			res.status(401).json({ message: "Password length must be more than 8 character" });
		} else {
			if (passwordValidation) {
				const salt = bcrypt.genSaltSync(15);
				const hash = bcrypt.hashSync(password, salt);
				const email_token = crypto.randomBytes(65).toString("hex");

				const dataUser = {
					...req.body,
					email_token,
				};

				const data = await userModel.insertDataUser({ name: name.trim(), phone_number: phone_number.trim(), email: email.trim(), password: hash, email_token });

				if (!data.rowCount) {
					return res.status(400).json({ message: "Failed create new account!" });
				}

				sendMail(dataUser)
					.then(() => {
						console.log("Verification email is sent to your email!!!");
					})
					.catch((err) => console.log(err));

				res.status(200).json({
					message: "Data added successfully. Verification email is sent to your email!!!",
					result: data.rows[0],
				});
			} else {
				res.status(401).json({ message: "Password and confirm password must be the same" });
			}
		}
	} catch (error) {
		if (error.code === "23505") {
			res.status(401).json({ message: "Email already exist" });
		} else {
			res.status(400).json({ message: "Program Error!!!" });
		}
	}
};

const verifiedEmail = async (req, res) => {
	try {
		const { token } = req.query;
		const getData = await userModel.findToken(token);

		if (!getData.rowCount) {
			return res.status(400).json({ message: "Token is invalid" });
		}

		const { user_id } = getData.rows[0];

		const data = { token: null, isverified: true, user_id };

		const updateData = await userModel.verifiedEmail(data);
		res.status(200).json({ message: "Email has been successfully verified!", result: updateData?.rows[0] });
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

// Expects the refresh token from login as the bearer token, and replaces it with a new one.
const refreshToken = async (req, res) => {
	try {
		const token = getBearerToken(req);
		if (!token) {
			return res.status(401).json({ message: "Please input token first" });
		}
		const consumed = await refreshTokenModel.consumeToken(token);
		if (!consumed.rowCount) {
			return res.status(401).json({ message: "Refresh token is invalid or expired" });
		}
		const { user_id } = consumed.rows[0];
		const getData = await userModel.getDataById(user_id);
		const refresh_token = await refreshTokenModel.createToken(user_id);
		res.set("Cache-Control", "no-store");
		res.status(200).json({ token: signAccessToken(getData.rows[0]), refresh_token });
	} catch (error) {
		res.status(400).json({ message: "Program error!!" });
	}
};

const logout = async (req, res) => {
	try {
		const token = getBearerToken(req);
		if (token) {
			await refreshTokenModel.consumeToken(token);
		}
		res.status(200).json({ message: "Logout successfully" });
	} catch (error) {
		res.status(400).json({ message: "Program error!!" });
	}
};

module.exports = { login, insertNewUser, verifiedEmail, refreshToken, logout };

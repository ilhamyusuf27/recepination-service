require("dotenv").config();
const nodemailer = require("nodemailer");

if (process.env.ENV_MODE === "prod" && !process.env.BASE_URL) {
	throw new Error("BASE_URL is required in production to build email verification links");
}
const baseUrl = (process.env.BASE_URL || `http://localhost:${process.env.PORT || 8000}`).replace(/\/+$/, "");

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const sendMail = async (data) => {
	const { name, email, email_token } = data;

	const transporter = nodemailer.createTransport({
		service: "gmail",
		auth: {
			user: process.env.EMAIL,
			pass: process.env.PASS_EMAIL,
		},
	});

	await transporter.sendMail({
		from: { name: "Recipenation", address: process.env.EMAIL },
		to: email,
		subject: `Verify your email!`,
		html: `<h2>${escapeHtml(name)}! Thanks for registering on our site</h2>
							<h4>Please verify your mail to continue...</h4>
							<a href='${baseUrl}/user/verify-email?token=${email_token}'>Verify Your Email!</a>`,
	});
};

module.exports = sendMail;

const nodemailer = require("nodemailer");
const env = require("../config/env");

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const sendMail = async ({ name, email, email_token }) => {
	const transporter = nodemailer.createTransport({
		service: "gmail",
		auth: {
			user: env.EMAIL,
			pass: env.PASS_EMAIL,
		},
	});

	await transporter.sendMail({
		from: { name: "Recipenation", address: env.EMAIL },
		to: email,
		subject: `Verify your email!`,
		html: `<h2>${escapeHtml(name)}! Thanks for registering on our site</h2>
							<h4>Please verify your mail to continue...</h4>
							<a href='${env.BASE_URL}/user/verify-email?token=${email_token}'>Verify Your Email!</a>`,
	});
};

module.exports = sendMail;

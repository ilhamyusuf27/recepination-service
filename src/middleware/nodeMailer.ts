import nodemailer from "nodemailer";
import env from "../config/env.ts";

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

interface VerificationMail {
	name: string;
	email: string;
	email_token: string;
	redirect_to?: string | undefined;
}

const sendMail = async ({ name, email, email_token, redirect_to }: VerificationMail) => {
	const query = new URLSearchParams({ token: email_token, ...(redirect_to && { redirect_to }) }).toString();
	const transporter = nodemailer.createTransport({
		service: "gmail",
		auth: {
			user: env.EMAIL,
			pass: env.PASS_EMAIL,
		},
	});

	await transporter.sendMail({
		from: { name: "Recipenation", address: env.EMAIL ?? "" },
		to: email,
		subject: `Verify your email!`,
		html: `<h2>${escapeHtml(name)}! Thanks for registering on our site</h2>
							<h4>Please verify your mail to continue...</h4>
							<a href='${env.BASE_URL}/user/verify-email?${escapeHtml(query)}'>Verify Your Email!</a>`,
	});
};

export default sendMail;

import nodemailer from "nodemailer";
import env from "../config/env.ts";
import logger from "../config/logger.ts";

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

interface Mail {
	to: string;
	subject: string;
	heading: string;
	text: string;
	link: string;
	linkText: string;
}

const send = async ({ to, subject, heading, text, link, linkText }: Mail) => {
	// Lets the links be tried out locally without a mail account. Production requires EMAIL.
	if (!env.EMAIL && env.ENV_MODE === "dev") {
		logger.warn({ to, subject, link }, "EMAIL is not set, so this email was not sent");
		return;
	}
	const transporter = nodemailer.createTransport({
		service: "gmail",
		auth: {
			user: env.EMAIL,
			pass: env.PASS_EMAIL,
		},
	});

	await transporter.sendMail({
		from: { name: "Recipenation", address: env.EMAIL ?? "" },
		to,
		subject,
		html: `<h2>${escapeHtml(heading)}</h2>
							<h4>${escapeHtml(text)}</h4>
							<a href='${escapeHtml(link)}'>${escapeHtml(linkText)}</a>`,
	});
};

/** Not awaited by callers: a slow mail server should not delay the response. */
const sendInBackground = (mail: Mail) => {
	send(mail).catch((error: unknown) => logger.error({ err: error, subject: mail.subject }, "Email failed"));
};

interface Recipient {
	name: string;
	email: string;
	token: string;
}

const apiLink = (path: string, token: string, redirect_to?: string) => `${env.BASE_URL}${path}?${new URLSearchParams({ token, ...(redirect_to && { redirect_to }) }).toString()}`;

export const sendVerification = ({ name, email, token, redirect_to }: Recipient & { redirect_to?: string | undefined }) =>
	sendInBackground({
		to: email,
		subject: "Verify your email!",
		heading: `${name}! Thanks for registering on our site`,
		text: "Please verify your mail to continue...",
		link: apiLink("/user/verify-email", token, redirect_to),
		linkText: "Verify Your Email!",
	});

export const sendEmailChange = ({ name, email, token, redirect_to }: Recipient & { redirect_to?: string | undefined }) =>
	sendInBackground({
		to: email,
		subject: "Confirm your new email",
		heading: `Hi ${name}, confirm your new email address`,
		text: "Your account keeps its old address until you open this link. It works once, for 24 hours. If you did not ask for this, ignore this email.",
		link: apiLink("/user/confirm-email", token, redirect_to),
		linkText: "Confirm new email",
	});

/** The link opens the frontend's own page, which sends the token back with the new password. */
export const sendPasswordReset = ({ name, email, token, redirect_to }: Recipient & { redirect_to: string }) =>
	sendInBackground({
		to: email,
		subject: "Reset your password",
		heading: `Hi ${name}, reset your password`,
		text: "This link works once, for 1 hour. If you did not ask for this, ignore this email and your password stays the same.",
		link: `${redirect_to}/reset-password?token=${token}`,
		linkText: "Choose a new password",
	});

const { z } = require("zod");
const { id, text, keepIfBlank } = require("./common");

const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after this.

const name = text("Name", 150);
const phone_number = text("Phone number", 150);
const email = text("Email", 150).pipe(z.email("Email is invalid"));

const registration = z
	.object({
		name,
		phone_number,
		email,
		password: z
			.string("Password is required")
			.min(8, "Password must be at least 8 characters")
			.refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, `Password must be at most ${MAX_PASSWORD_BYTES} characters`),
		rePassword: z.string("Password and confirm password must be the same"),
	})
	.refine((data) => data.password === data.rePassword, { path: ["rePassword"], message: "Password and confirm password must be the same" });

const login = z.object({
	email: z.string("Email is required").trim().min(1, "Email is required"),
	password: z.string("Password is required").min(1, "Password is required"),
});

const verifyEmail = z.object({ token: z.string("Token is invalid").min(1, "Token is invalid") });

const update = z.object({
	name: keepIfBlank(name),
	phone_number: keepIfBlank(phone_number),
	email: keepIfBlank(email),
});

const remove = z.object({ user_id: id("User id") });

module.exports = { registration, login, verifyEmail, update, remove };

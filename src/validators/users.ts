import { z } from "zod";
import env from "../config/env.ts";
import { id, text, keepIfBlank } from "./common.ts";

const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after this.

const name = text("Name", 150);
const phone_number = text("Phone number", 150);
const email = text("Email", 150).pipe(z.email("Email is invalid"));

// The frontend to return to after verifying the email address. Limited to our own frontends, so that
// links to this API cannot send people to other sites.
const redirect_to = z.string().refine((value) => env.CORS_ORIGIN.includes(value), "Redirect address is not allowed").optional();

export const registration = z
	.object({
		name,
		phone_number,
		email,
		password: z
			.string("Password is required")
			.min(8, "Password must be at least 8 characters")
			.refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, `Password must be at most ${MAX_PASSWORD_BYTES} characters`),
		redirect_to,
		rePassword: z.string("Password and confirm password must be the same"),
	})
	.refine((data) => data.password === data.rePassword, { path: ["rePassword"], message: "Password and confirm password must be the same" });

export const login = z.object({
	email: z.string("Email is required").trim().min(1, "Email is required"),
	password: z.string("Password is required").min(1, "Password is required"),
});

export const verifyEmail = z.object({ token: z.string("Token is invalid").min(1, "Token is invalid"), redirect_to });

export const update = z.object({
	name: keepIfBlank(name),
	phone_number: keepIfBlank(phone_number),
	email: keepIfBlank(email),
});

export const remove = z.object({ user_id: id("User id") });

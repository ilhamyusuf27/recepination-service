import { z } from "zod";
import env from "../config/env.ts";
import { id, text, keepIfBlank } from "./common.ts";

const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after this.

const name = text("Name", 150);
const phone_number = text("Phone number", 150);
const email = text("Email", 150).pipe(z.email("Email is invalid"));

// The frontend that links in emails return to. Limited to our own frontends, so that
// links to this API cannot send people to other sites.
const redirect_to = z.string("Redirect address is required").refine((value) => env.CORS_ORIGIN.includes(value), "Redirect address is not allowed");

const token = z.string("Token is invalid").min(1, "Token is invalid");
const current_password = z.string("Current password is required").min(1, "Current password is required");

const newPassword = {
	password: z
		.string("Password is required")
		.min(8, "Password must be at least 8 characters")
		.refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, `Password must be at most ${MAX_PASSWORD_BYTES} characters`),
	rePassword: z.string("Password and confirm password must be the same"),
};
const withMatchingPasswords = <T extends z.ZodType<{ password: string; rePassword: string }>>(schema: T) =>
	schema.refine((data) => data.password === data.rePassword, { path: ["rePassword"], message: "Password and confirm password must be the same" });

export const registration = withMatchingPasswords(z.object({ name, phone_number, email, redirect_to: redirect_to.optional(), ...newPassword }));

/** Forgot password. The link in the email opens a page of the frontend, so its address is needed. */
export const forgotPassword = z.object({ email, redirect_to });
export const resendVerification = z.object({ email, redirect_to: redirect_to.optional() });
export const resetPassword = withMatchingPasswords(z.object({ token, ...newPassword }));
export const changePassword = withMatchingPasswords(z.object({ current_password, ...newPassword }));
export const removeSelf = z.object({ current_password });

export const login = z.object({
	email: z.string("Email is required").trim().min(1, "Email is required"),
	password: z.string("Password is required").min(1, "Password is required"),
});

/** For the links in emails. */
export const emailLink = z.object({ token, redirect_to: redirect_to.optional() });

export const update = z.object({
	name: keepIfBlank(name),
	phone_number: keepIfBlank(phone_number),
	email: keepIfBlank(email),
	// Both only matter when the email changes.
	current_password: keepIfBlank(current_password),
	redirect_to: redirect_to.optional(),
});

export const remove = z.object({ user_id: id("User id") });

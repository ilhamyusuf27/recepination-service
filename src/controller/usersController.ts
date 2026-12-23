import type { RequestHandler } from "express";
import { hasCode, UNIQUE_VIOLATION } from "../database/errors.ts";
import { getUser } from "../middleware/authenticate.ts";
import { sendEmailChange } from "../middleware/nodeMailer.ts";
import * as accountTokenModel from "../model/accountTokenModel.ts";
import * as model from "../model/usersModel.ts";
import type { UserRow } from "../types.ts";
import { assertNotDemo } from "../utils/demo.ts";
import HttpError from "../utils/HttpError.ts";
import { checkPassword, hashPassword } from "../utils/passwords.ts";
import uploadImage from "../utils/uploadImage.ts";
import { idParam, pagination, parse } from "../validators/common.ts";
import * as schemas from "../validators/users.ts";
import { createSession } from "./authController.ts";

const findSelf = async (user_id: number) => {
	const user = await model.getById(user_id);
	if (!user) {
		throw new HttpError(404, "User not found");
	}
	return user;
};

// Not 401, which tells clients that the session has ended.
const assertPassword = async (user: UserRow, password: string) => {
	if (!(await checkPassword(password, user.password))) {
		throw new HttpError(403, "Current password is wrong");
	}
};

export const getDataUsers: RequestHandler = async (req, res) => {
	const { page, limit } = parse(pagination, req.query);
	const [total_data, result] = await Promise.all([model.countAll(), model.getPage({ page, limit })]);
	if (!result.length) {
		throw new HttpError(404, "No users found");
	}
	res.json({ total_data, result, page, limit });
};

export const getDataById: RequestHandler = async (req, res) => {
	const { id } = parse(idParam("User id"), req.params);
	const user = await model.getPublicById(id);
	if (!user) {
		throw new HttpError(404, "User not found");
	}
	res.json({ result: [user] });
};

export const getOwnData: RequestHandler = async (req, res) => {
	const user = await model.getOwnById(getUser(req).user_id);
	if (!user) {
		throw new HttpError(404, "User not found");
	}
	res.json({ result: [user] });
};

export const updateUser: RequestHandler = async (req, res) => {
	const { user_id } = getUser(req);
	const { name, phone_number, email, current_password, redirect_to } = parse(schemas.update, req.body);
	const current = await findSelf(user_id);

	const newEmail = email && email !== current.email ? email : undefined;
	if (newEmail) {
		assertNotDemo(current, "The demo account's email cannot be changed");
		// Whoever controls the address can reset the password, so a borrowed session is not enough.
		if (!current_password) {
			throw new HttpError(400, "Enter your current password to change your email");
		}
		await assertPassword(current, current_password);
		if (await model.getByEmail(newEmail)) {
			throw new HttpError(409, "Email is already in use");
		}
	}

	const photo_profil = req.file ? await uploadImage(req.file) : current.photo_profil;
	const newName = name ?? current.name;
	await model.update({ user_id, name: newName, phone_number: phone_number ?? current.phone_number, photo_profil });
	if (!newEmail) {
		res.json({ message: "Profile updated successfully" });
		return;
	}

	// The address only changes once the link sent to it is opened.
	const token = await accountTokenModel.createEmailChange(user_id, newEmail);
	sendEmailChange({ name: newName, email: newEmail, token, redirect_to });
	res.locals.emailSent = true; // Counted by emailChangeLimit.
	res.json({ message: `Profile updated. To change your email, open the link we sent to ${newEmail}`, pending_email: newEmail });
};

export const confirmEmail: RequestHandler = async (req, res) => {
	const { token, redirect_to } = parse(schemas.emailLink, req.query);
	let changed = false;
	try {
		changed = await accountTokenModel.confirmEmailChange(token);
	} catch (error) {
		// Someone else registered the address in the meantime.
		if (!hasCode(error, UNIQUE_VIOLATION)) throw error;
	}
	if (redirect_to) {
		res.redirect(303, `${redirect_to}/email-changed?success=${changed}`);
		return;
	}
	if (!changed) {
		throw new HttpError(400, "This link is invalid or has expired, or the email is already in use");
	}
	res.json({ message: "Email changed successfully" });
};

export const changePassword: RequestHandler = async (req, res) => {
	const { current_password, password } = parse(schemas.changePassword, req.body);
	const user = await findSelf(getUser(req).user_id);
	assertNotDemo(user, "The demo account's password cannot be changed");
	await assertPassword(user, current_password);
	await model.changePassword(user.user_id, await hashPassword(password));
	// All sessions have ended, so this device gets a new one.
	res.set("Cache-Control", "no-store");
	res.json({ message: "Password changed successfully", ...(await createSession(user)) });
};

export const deleteSelf: RequestHandler = async (req, res) => {
	const { current_password } = parse(schemas.removeSelf, req.body);
	const user = await findSelf(getUser(req).user_id);
	assertNotDemo(user, "The demo account cannot be deleted");
	await assertPassword(user, current_password);
	await model.remove(user.user_id);
	res.json({ message: "Your account was deleted" });
};

export const updateImageUser: RequestHandler = async (req, res) => {
	const { user_id } = getUser(req);
	if (!req.file) {
		throw new HttpError(400, "Please upload an image");
	}
	if (!(await model.updatePhoto(user_id, await uploadImage(req.file)))) {
		throw new HttpError(404, "User not found");
	}
	res.json({ message: "Photo updated successfully" });
};

export const deleteUser: RequestHandler = async (req, res) => {
	const { user_id } = parse(schemas.remove, req.body);
	if (!(await model.remove(user_id))) {
		throw new HttpError(404, "User not found");
	}
	res.json({ message: "User deleted successfully" });
};

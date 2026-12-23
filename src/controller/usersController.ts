import type { RequestHandler } from "express";
import env from "../config/env.ts";
import { hasCode, UNIQUE_VIOLATION } from "../database/errors.ts";
import { getUser } from "../middleware/authenticate.ts";
import * as model from "../model/usersModel.ts";
import HttpError from "../utils/HttpError.ts";
import uploadImage from "../utils/uploadImage.ts";
import { idParam, pagination, parse } from "../validators/common.ts";
import * as schemas from "../validators/users.ts";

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
	const { name, phone_number, email } = parse(schemas.update, req.body);

	const current = await model.getById(user_id);
	if (!current) {
		throw new HttpError(404, "User not found");
	}
	// Anyone can log in to the demo account, so a new address would lock everyone else out.
	if (email && email !== current.email && current.email === env.DEMO_EMAIL) {
		throw new HttpError(403, "The demo account's email cannot be changed");
	}

	const photo_profil = req.file ? await uploadImage(req.file) : current.photo_profil;
	try {
		await model.update({
			user_id,
			name: name ?? current.name,
			phone_number: phone_number ?? current.phone_number,
			email: email ?? current.email,
			photo_profil,
		});
	} catch (error) {
		if (hasCode(error, UNIQUE_VIOLATION)) {
			throw new HttpError(409, "Email is already in use");
		}
		throw error;
	}
	res.json({ message: "Profile updated successfully" });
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

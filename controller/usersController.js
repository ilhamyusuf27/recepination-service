const model = require("../model/usersModel");
const HttpError = require("../utils/HttpError");
const uploadImage = require("../utils/uploadImage");

const UNIQUE_VIOLATION = "23505";

const getDataUsers = async (req, res) => {
	const { page, limit } = req.valid.query;
	const [total_data, result] = await Promise.all([model.countAll(), model.getPage({ page, limit })]);
	if (!result.length) {
		throw new HttpError(404, "No users found");
	}
	res.json({ total_data, result, page, limit });
};

const getDataById = async (req, res) => {
	const { id } = req.valid.params;
	const user = await model.getPublicById(id);
	if (!user) {
		throw new HttpError(404, "User not found");
	}
	res.json({ result: [user] });
};

const updateUser = async (req, res) => {
	const { user_id } = req.user;
	const { name, phone_number, email } = req.valid.body;

	const current = await model.getById(user_id);
	if (!current) {
		throw new HttpError(404, "User not found");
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
		if (error.code === UNIQUE_VIOLATION) {
			throw new HttpError(409, "Email is already in use");
		}
		throw error;
	}
	res.json({ message: "Profile updated successfully" });
};

const updateImageUser = async (req, res) => {
	const { user_id } = req.user;
	if (!req.file) {
		throw new HttpError(400, "Please upload an image");
	}
	if (!(await model.updatePhoto(user_id, await uploadImage(req.file)))) {
		throw new HttpError(404, "User not found");
	}
	res.json({ message: "Photo updated successfully" });
};

const deleteUser = async (req, res) => {
	const { user_id } = req.valid.body;
	if (!(await model.remove(user_id))) {
		throw new HttpError(404, "User not found");
	}
	res.json({ message: "User deleted successfully" });
};

module.exports = { getDataUsers, getDataById, updateUser, deleteUser, updateImageUser };

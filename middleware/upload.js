const multer = require("multer");
const HttpError = require("../utils/HttpError");

const MAX_SIZE = 1 * 1000 * 1000;
const IMAGE_TYPES = ["image/png", "image/jpg", "image/jpeg"];

const createUpload = (directory, field) =>
	multer({
		storage: multer.diskStorage({
			destination: directory,
			filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
		}),
		fileFilter: (req, file, cb) => {
			if (IMAGE_TYPES.includes(file.mimetype)) {
				cb(null, true);
			} else {
				cb(new HttpError(400, "Only .png, .jpg and .jpeg images are allowed"));
			}
		},
		limits: { fileSize: MAX_SIZE },
	}).single(field);

module.exports = {
	recipeUpload: createUpload("./images/recipes/", "recipe_images"),
	userUpload: createUpload("./images/users/", "photo_profil"),
};

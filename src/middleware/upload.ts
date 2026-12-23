import multer from "multer";
import HttpError from "../utils/HttpError.ts";

const MAX_SIZE = 1 * 1000 * 1000;
const IMAGE_TYPES = ["image/png", "image/jpg", "image/jpeg"];

const createUpload = (directory: string, field: string) =>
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

export const recipeUpload = createUpload("./images/recipes/", "recipe_images");
export const userUpload = createUpload("./images/users/", "photo_profil");

const cloudinary = require("../middleware/cloudinary");
const HttpError = require("./HttpError");

/** Sends an uploaded file to Cloudinary and returns its URL. */
const uploadImage = async (file) => {
	try {
		const { secure_url } = await cloudinary.uploader.upload(file.path, { folder: "recipe" });
		return secure_url;
	} catch (error) {
		// Cloudinary rejects with a plain object. 400 means the file itself is not a valid image.
		if (error?.http_code === 400) {
			throw new HttpError(400, "The image could not be processed", { cause: error });
		}
		throw new HttpError(502, "Image upload failed, please try again later", { cause: error });
	}
};

module.exports = uploadImage;

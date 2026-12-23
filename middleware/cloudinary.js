const cloudinary = require("cloudinary").v2;
const env = require("../config/env");

cloudinary.config({
	cloud_name: env.CLOUD_NAME,
	api_key: env.CLOUD_KEY,
	api_secret: env.CLOUD_SECRET,
});

module.exports = cloudinary;

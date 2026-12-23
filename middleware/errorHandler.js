const { MulterError } = require("multer");
const { ZodError } = require("zod");
const HttpError = require("../utils/HttpError");

const FOREIGN_KEY_VIOLATION = "23503";

/** Decides what the client may see. Anything unexpected becomes a 500 without details. */
const toResponse = (error) => {
	if (error instanceof HttpError) {
		return { status: error.status, body: { message: error.message } };
	}
	if (error instanceof ZodError) {
		const errors = error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
		return { status: 400, body: { message: errors[0].message, errors } };
	}
	if (error instanceof MulterError) {
		return { status: 400, body: { message: error.code === "LIMIT_FILE_SIZE" ? "File is too large, the maximum is 1 MB" : error.message } };
	}
	if (error.code === FOREIGN_KEY_VIOLATION) {
		return { status: 404, body: { message: "The recipe or user no longer exists" } };
	}
	// Express's own errors, such as malformed JSON.
	if (error.expose && error.status >= 400 && error.status < 500) {
		return { status: error.status, body: { message: error.type === "entity.parse.failed" ? "Invalid JSON" : error.message } };
	}
	return { status: 500, body: { message: "Internal server error" } };
};

// Express recognises error handlers by their four parameters.
const errorHandler = (error, req, res, next) => {
	if (res.headersSent) {
		return next(error);
	}
	const { status, body } = toResponse(error);
	if (status >= 500) {
		res.err = error; // Picked up by the request logger.
	}
	res.status(status).json(body);
};

module.exports = errorHandler;

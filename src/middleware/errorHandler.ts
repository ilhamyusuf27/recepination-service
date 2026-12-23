import type { ErrorRequestHandler } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { FOREIGN_KEY_VIOLATION, hasCode } from "../database/errors.ts";
import HttpError from "../utils/HttpError.ts";

/** Express's own errors, such as malformed JSON. "expose" marks a message that is safe to show. */
const isExposedError = (error: unknown): error is Error & { status: number; type?: string } =>
	error instanceof Error && "expose" in error && error.expose === true && "status" in error && typeof error.status === "number";

/** Decides what the client may see. Anything unexpected becomes a 500 without details. */
const toResponse = (error: unknown) => {
	if (error instanceof HttpError) {
		return { status: error.status, body: { message: error.message } };
	}
	if (error instanceof ZodError) {
		const errors = error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
		return { status: 400, body: { message: errors[0]?.message ?? "Invalid input", errors } };
	}
	if (error instanceof MulterError) {
		return { status: 400, body: { message: error.code === "LIMIT_FILE_SIZE" ? "File is too large, the maximum is 1 MB" : error.message } };
	}
	if (hasCode(error, FOREIGN_KEY_VIOLATION)) {
		return { status: 404, body: { message: "The recipe or user no longer exists" } };
	}
	if (isExposedError(error)) {
		return { status: error.status, body: { message: error.type === "entity.parse.failed" ? "Invalid JSON" : error.message } };
	}
	return { status: 500, body: { message: "Internal server error" } };
};

// Express recognises error handlers by their four parameters.
const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
	if (res.headersSent) {
		return next(error);
	}
	const { status, body } = toResponse(error);
	if (status >= 500) {
		// Picked up by the request logger.
		res.err = error instanceof Error ? error : new Error("Unknown error", { cause: error });
	}
	res.status(status).json(body);
};

export default errorHandler;

/** An error whose message is safe to show to the client. */
class HttpError extends Error {
	constructor(status, message, options) {
		super(message, options);
		this.name = "HttpError";
		this.status = status;
	}
}

module.exports = HttpError;

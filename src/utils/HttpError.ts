/** An error whose message is safe to show to the client. */
export default class HttpError extends Error {
	readonly status: number;

	constructor(status: number, message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = "HttpError";
		this.status = status;
	}
}

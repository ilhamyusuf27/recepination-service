import { pinoHttp } from "pino-http";
import logger from "../config/logger.ts";

export default pinoHttp({
	logger,
	customLogLevel: (req, res, error) => (error || res.statusCode >= 500 ? "error" : "info"),
	serializers: {
		// Leaves out headers and the query string, which can hold access and verification tokens.
		req: (req: { id: unknown; method: string; url: string }) => ({ id: req.id, method: req.method, path: req.url.split("?")[0] }),
		res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
	},
});

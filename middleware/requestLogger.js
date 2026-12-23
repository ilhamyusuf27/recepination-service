const pinoHttp = require("pino-http");
const logger = require("../config/logger");

module.exports = pinoHttp({
	logger,
	customLogLevel: (req, res, error) => (error || res.statusCode >= 500 ? "error" : "info"),
	serializers: {
		// Leaves out headers and the query string, which can hold access and verification tokens.
		req: (req) => ({ id: req.id, method: req.method, path: req.url.split("?")[0] }),
		res: (res) => ({ statusCode: res.statusCode }),
	},
});

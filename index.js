require("dotenv").config({ quiet: true });

const start = async () => {
	// Loaded here because they read process.env, and so that invalid settings are reported below.
	const env = require("./config/env");
	const logger = require("./config/logger");
	const db = require("./db");
	const app = require("./app");

	// Fail at startup rather than on the first request.
	try {
		await db.query("SELECT 1");
	} catch (error) {
		throw new Error(`Could not connect to the database: ${error.message || error.code}`, { cause: error });
	}

	app.listen(env.PORT, (error) => {
		if (error) {
			logger.fatal({ err: error }, "Could not start the server");
			process.exit(1);
		}
		logger.info(`App is running on port ${env.PORT}`);
	});
};

start().catch((error) => {
	console.error(error.message);
	process.exit(1);
});

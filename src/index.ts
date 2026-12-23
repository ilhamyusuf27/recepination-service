import "./config/loadEnv.ts";

const start = async () => {
	// Loaded here so that invalid settings are reported by the catch below.
	const { default: env } = await import("./config/env.ts");
	const { default: logger } = await import("./config/logger.ts");
	const { default: db } = await import("./database/pool.ts");
	const { default: app } = await import("./app.ts");

	// Fail at startup rather than on the first request.
	try {
		await db.query("SELECT 1");
	} catch (error) {
		throw new Error(`Could not connect to the database: ${String(error)}`, { cause: error });
	}

	app.listen(env.PORT, (error) => {
		if (error) {
			logger.fatal({ err: error }, "Could not start the server");
			process.exit(1);
		}
		logger.info(`App is running on port ${env.PORT}`);
	});
};

start().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});

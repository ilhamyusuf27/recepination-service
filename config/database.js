const { env } = process;

const config = env.DATABASE_URL
	? { connectionString: env.DATABASE_URL }
	: { user: env.DB_USER, host: env.DB_HOST, database: env.DB_NAME, password: env.DB_PASS, port: env.DB_PORT };

if (env.ENV_MODE === "prod") {
	config.ssl = { rejectUnauthorized: env.DB_SSL_NO_VERIFY !== "true" };
}

module.exports = config;

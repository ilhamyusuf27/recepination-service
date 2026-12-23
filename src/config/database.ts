import type { PoolConfig } from "pg";

// Separate from env.ts so that the scripts only need the database settings.
const { env } = process;

const config: PoolConfig = env.DATABASE_URL
	? { connectionString: env.DATABASE_URL }
	: { user: env.DB_USER, host: env.DB_HOST, database: env.DB_NAME, password: env.DB_PASS, port: Number(env.DB_PORT) || 5432 };

if (env.ENV_MODE === "prod") {
	config.ssl = { rejectUnauthorized: env.DB_SSL_NO_VERIFY !== "true" };
}

export default config;

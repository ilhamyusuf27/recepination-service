// Usage: npm run migrate, or npm run migrate:down to undo the latest migration.
import "../src/config/loadEnv.ts";
import path from "node:path";
import { runner } from "node-pg-migrate";
import databaseUrl from "../src/config/database.ts";

const direction = process.argv[2] === "down" ? "down" : "up";

runner({
	databaseUrl,
	dir: path.join(import.meta.dirname, "../migrations"),
	migrationsTable: "pgmigrations",
	direction,
	count: direction === "down" ? 1 : Infinity,
}).catch((error: unknown) => {
	console.error("Migration failed:", String(error));
	process.exit(1);
});

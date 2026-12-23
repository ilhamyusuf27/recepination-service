// Usage: npm run migrate, or npm run migrate:down to undo the latest migration.
require("dotenv").config({ quiet: true });
const path = require("path");
const { runner } = require("node-pg-migrate");
const databaseUrl = require("../config/database");

const direction = process.argv[2] === "down" ? "down" : "up";

runner({
	databaseUrl,
	dir: path.join(__dirname, "../migrations"),
	migrationsTable: "pgmigrations",
	direction,
	count: direction === "down" ? 1 : Infinity,
}).catch((error) => {
	console.error("Migration failed:", error.message || error.code);
	process.exit(1);
});

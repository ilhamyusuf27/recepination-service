// Must run before anything that reads process.env.
require("dotenv").config({ quiet: true });
const app = require("./app");
const db = require("./db");

const port = process.env.PORT || 8000;

const start = async () => {
	// Fail at startup rather than on the first request.
	await db.query("SELECT 1");
	console.log("connected");
	app.listen(port, () => {
		console.log("App is running...");
	});
};

start().catch((error) => {
	console.error("Could not connect to the database:", error.message || error.code);
	process.exit(1);
});

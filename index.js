// Must run before anything that reads process.env.
require("dotenv").config({ quiet: true });
const app = require("./app");

const port = process.env.PORT || 8000;

app.listen(port, () => {
	console.log("App is running...");
});

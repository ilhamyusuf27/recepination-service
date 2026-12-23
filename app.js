const express = require("express");
const helmet = require("helmet");
const cors = require("cors");

const env = require("./config/env");
const errorHandler = require("./middleware/errorHandler");
const requestLogger = require("./middleware/requestLogger");
const HttpError = require("./utils/HttpError");

const app = express();

// Number of reverse proxies in front of the app, so rate limits see the real client IP.
app.set("trust proxy", env.TRUST_PROXY);

app.use(requestLogger);
app.use(helmet({ crossOriginResourcePolicy: false }));
// Before the body parsers, so that browsers can also read their errors.
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/images/recipes", express.static("images/recipes"));
app.use("/images/user", express.static("images/users"));

app.use(require("./routes/authRoutes"));
app.use(require("./routes/usersRoutes"));
app.use(require("./routes/recipeRoutes"));
app.use(require("./routes/commentRoutes"));
app.use(require("./routes/reactionRoutes"));

app.use(() => {
	throw new HttpError(404, "Route not found");
});
app.use(errorHandler);

module.exports = app;

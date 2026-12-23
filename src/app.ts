import express from "express";
import helmet from "helmet";
import cors from "cors";

import env from "./config/env.ts";
import errorHandler from "./middleware/errorHandler.ts";
import requestLogger from "./middleware/requestLogger.ts";
import authRoutes from "./routes/authRoutes.ts";
import commentRoutes from "./routes/commentRoutes.ts";
import reactionRoutes from "./routes/reactionRoutes.ts";
import recipeRoutes from "./routes/recipeRoutes.ts";
import usersRoutes from "./routes/usersRoutes.ts";
import HttpError from "./utils/HttpError.ts";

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

app.use(authRoutes);
app.use(usersRoutes);
app.use(recipeRoutes);
app.use(commentRoutes);
app.use(reactionRoutes);

app.use(() => {
	throw new HttpError(404, "Route not found");
});
app.use(errorHandler);

export default app;

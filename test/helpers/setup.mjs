import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { runner } from "node-pg-migrate";
import request from "supertest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const require = createRequire(path.join(root, "app.js"));

export const SECRET = "test-secret";
export const PASSWORD = "password1";
export const UPLOADED_URL = "https://cdn.example/image.png";

const replaceModule = (id, exports) => {
	const filename = require.resolve(id);
	require.cache[filename] = { id: filename, filename, loaded: true, exports };
};

// Same interface as pg: works with a callback or as a promise.
const createDatabase = (pg) => ({
	query(sql, params, callback) {
		if (typeof params === "function") {
			callback = params;
			params = [];
		}
		const values = (params || []).map((value) => (value === undefined ? null : value));
		const result = pg.query(sql, values).then((res) => ({
			rows: res.rows,
			rowCount: /^\s*select/i.test(sql) ? res.rows.length : res.affectedRows,
		}));
		if (!callback) return result;
		result.then((res) => callback(null, res), callback);
	},
});

/** Runs the real migrations. Options are passed to node-pg-migrate, e.g. { direction: "down", count: 1 }. */
export const migrate = (pg, options = {}) =>
	runner({
		// Without values the text may hold several statements, which only exec() accepts.
		dbClient: { query: async (sql, values) => (values ? pg.query(sql, values) : (await pg.exec(sql)).at(-1)) },
		dir: path.join(root, "migrations"),
		migrationsTable: "pgmigrations",
		direction: "up",
		noLock: true,
		log: () => {},
		...options,
	});

/** Starts the real app on an in-memory Postgres, with email and Cloudinary faked. */
export const createTestApp = async () => {
	Object.assign(process.env, {
		SECRET_KEY: SECRET,
		ENV_MODE: "dev",
		EMAIL: "noreply@example.com",
		BASE_URL: "https://api.example",
		CORS_ORIGIN: "http://localhost:3000,https://recipenation.vercel.app",
		TRUST_PROXY: "0",
	});

	// Uploads are written relative to the working directory; keep them out of the repo.
	const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "recipenation-test-"));
	fs.mkdirSync(path.join(workDir, "images/recipes"), { recursive: true });
	fs.mkdirSync(path.join(workDir, "images/users"), { recursive: true });
	process.chdir(workDir);

	const pg = new PGlite();
	await migrate(pg);

	const mails = [];
	replaceModule("./db", createDatabase(pg));
	replaceModule("nodemailer", { createTransport: (options) => ({ sendMail: async (mail) => mails.push({ options, mail }) }) });
	replaceModule("./middleware/cloudinary", { uploader: { upload: async () => ({ secure_url: UPLOADED_URL }) } });

	const app = require("./app");
	const jwt = require("jsonwebtoken");
	const passwordHash = require("bcrypt").hashSync(PASSWORD, 4);

	const tokenFor = (user, options = { expiresIn: "30m" }, secret = SECRET) => jwt.sign({ user_id: user.user_id, name: user.name, email_user: user.email }, secret, options);

	const one = async (sql, params) => (await pg.query(sql, params)).rows[0];

	const createUser = async (name, { role = "user", isverified = true } = {}) => {
		const user = await one("INSERT INTO users (name, phone_number, email, password, role, isverified) VALUES ($1, '0812', $2, $3, $4, $5) RETURNING *", [
			name,
			`${name}@mail.test`,
			passwordHash,
			role,
			isverified,
		]);
		return { ...user, token: tokenFor(user) };
	};

	/** likes and saves are lists of users. */
	const createRecipe = async (owner, { likes = [], saves = [] } = {}) => {
		const recipe = await one("INSERT INTO recipe (user_id, title, ingredients, video_link) VALUES ($1, 'Soup', 'Water', '{video}') RETURNING *", [owner.user_id]);
		for (const user of likes) await pg.query("INSERT INTO recipe_likes (user_id, recipe_id) VALUES ($1, $2)", [user.user_id, recipe.recipe_id]);
		for (const user of saves) await pg.query("INSERT INTO recipe_saves (user_id, recipe_id) VALUES ($1, $2)", [user.user_id, recipe.recipe_id]);
		return recipe;
	};

	const createComment = (owner, recipe) => one("INSERT INTO comments (recipe_id, user_id, comment) VALUES ($1, $2, 'Nice') RETURNING *", [recipe.recipe_id, owner.user_id]);

	/** api("patch", "/path", user) returns a supertest request, signed in when a user or token is given. */
	const api = (method, url, auth) => {
		const req = request(app)[method](url);
		const token = auth?.token || auth;
		return token ? req.set("Authorization", `Bearer ${token}`) : req;
	};

	return { api, one, mails, tokenFor, createUser, createRecipe, createComment };
};

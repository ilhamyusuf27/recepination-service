import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { runner, type RunnerOption } from "node-pg-migrate";
import type { SendMailOptions } from "nodemailer";
import request from "supertest";
import { vi } from "vitest";
import type { Comment, Recipe, UserRow } from "../../src/types.ts";

const root = path.join(import.meta.dirname, "../..");

export const SECRET = "test-secret";
export const PASSWORD = "password1";
export const UPLOADED_URL = "https://cdn.example/image.png";

export type TestUser = UserRow & { token: string };
export type TestApp = Awaited<ReturnType<typeof createTestApp>>;

// Same interface as a pg pool.
const createDatabase = (pg: PGlite) => ({
	async query(sql: string, params: unknown[] = []) {
		const res = await pg.query(sql, params.map((value) => value ?? null));
		return { rows: res.rows, rowCount: /^\s*select/i.test(sql) ? res.rows.length : res.affectedRows };
	},
});

/** Runs the real migrations. Options are passed to node-pg-migrate, e.g. { direction: "down", count: 1 }. */
export const migrate = (pg: PGlite, options: Partial<RunnerOption> = {}) =>
	runner({
		// Without values the text may hold several statements, which only exec() accepts.
		dbClient: { query: async (sql: string, values?: unknown[]) => (values ? pg.query(sql, values) : (await pg.exec(sql)).at(-1)) },
		dir: path.join(root, "migrations"),
		migrationsTable: "pgmigrations",
		direction: "up",
		noLock: true,
		log: () => {},
		...options,
	} as RunnerOption);

/** Starts the real app on an in-memory Postgres, with email and Cloudinary faked. */
export const createTestApp = async () => {
	Object.assign(process.env, {
		SECRET_KEY: SECRET,
		ENV_MODE: "dev",
		EMAIL: "noreply@example.com",
		BASE_URL: "https://api.example",
		CORS_ORIGIN: "http://localhost:3000,https://recipenation.vercel.app",
		TRUST_PROXY: "0",
		LOG_LEVEL: "silent",
		DEMO_EMAIL: "demo@mail.test",
	});

	// Uploads are written relative to the working directory; keep them out of the repo.
	const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "recipenation-test-"));
	fs.mkdirSync(path.join(workDir, "images/recipes"), { recursive: true });
	fs.mkdirSync(path.join(workDir, "images/users"), { recursive: true });
	process.chdir(workDir);

	const pg = new PGlite();
	await migrate(pg);

	const mails: { options: { tls?: unknown }; mail: SendMailOptions & { html: string } }[] = [];
	const db = createDatabase(pg);
	const cloudinary = { uploader: { upload: () => Promise.resolve({ secure_url: UPLOADED_URL }) } };
	vi.doMock("../../src/database/pool.ts", () => ({ default: db }));
	vi.doMock("../../src/middleware/cloudinary.ts", () => ({ default: cloudinary }));
	vi.doMock("nodemailer", () => ({
		default: { createTransport: (options: { tls?: unknown }) => ({ sendMail: (mail: SendMailOptions & { html: string }) => Promise.resolve(mails.push({ options, mail })) }) },
	}));

	const { default: app } = await import("../../src/app.ts");
	const passwordHash = bcrypt.hashSync(PASSWORD, 4);

	const tokenFor = (user: UserRow, options: jwt.SignOptions = { expiresIn: "30m" }, secret = SECRET) => jwt.sign({ user_id: user.user_id, name: user.name, email_user: user.email }, secret, options);

	/** The first row of a query. */
	const one = async <Row>(sql: string, params?: unknown[]) => (await pg.query<Row>(sql, params)).rows[0] as Row;

	const createUser = async (name: string, { role = "user", isverified = true } = {}) => {
		const user = await one<UserRow>("INSERT INTO users (name, phone_number, email, password, role, isverified) VALUES ($1, '0812', $2, $3, $4, $5) RETURNING *", [
			name,
			`${name}@mail.test`,
			passwordHash,
			role,
			isverified,
		]);
		return { ...user, token: tokenFor(user) };
	};

	/** likes and saves are lists of users. */
	const createRecipe = async (owner: UserRow, { likes = [], saves = [] }: { likes?: UserRow[]; saves?: UserRow[] } = {}) => {
		const recipe = await one<Recipe>("INSERT INTO recipe (user_id, title, ingredients, video_link) VALUES ($1, 'Soup', 'Water', '{video}') RETURNING *", [owner.user_id]);
		for (const user of likes) await pg.query("INSERT INTO recipe_likes (user_id, recipe_id) VALUES ($1, $2)", [user.user_id, recipe.recipe_id]);
		for (const user of saves) await pg.query("INSERT INTO recipe_saves (user_id, recipe_id) VALUES ($1, $2)", [user.user_id, recipe.recipe_id]);
		return recipe;
	};

	const createComment = (owner: UserRow, recipe: Recipe) => one<Comment>("INSERT INTO comments (recipe_id, user_id, comment) VALUES ($1, $2, 'Nice') RETURNING *", [recipe.recipe_id, owner.user_id]);

	/** api("patch", "/path", user) returns a supertest request, signed in when a user or token is given. */
	const api = (method: "get" | "post" | "patch" | "delete", url: string, auth?: TestUser | string) => {
		const req = request(app)[method](url);
		const token = typeof auth === "string" ? auth : auth?.token;
		return token ? req.set("Authorization", `Bearer ${token}`) : req;
	};

	return { api, one, db, cloudinary, mails, tokenFor, createUser, createRecipe, createComment };
};

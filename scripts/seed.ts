// Adds sample data to an empty development database. Usage: npm run seed
import "../src/config/loadEnv.ts";
import bcrypt from "bcrypt";
import type { PoolClient } from "pg";
import db from "../src/database/pool.ts";

const PASSWORD = "password123";

const seed = async (client: PoolClient) => {
	const { rows } = await client.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM users");
	if (rows[0]?.total) {
		throw new Error("the database already has users, nothing was changed");
	}

	const hash = await bcrypt.hash(PASSWORD, 12);
	const addUser = async (name: string, role: string) => {
		const result = await client.query<{ user_id: number }>("INSERT INTO users (name, phone_number, email, password, role, isverified) VALUES ($1, '081200000000', $2, $3, $4, true) RETURNING user_id", [
			name,
			`${name.toLowerCase()}@example.com`,
			hash,
			role,
		]);
		return result.rows[0]!.user_id;
	};
	const addRecipe = async (user_id: number, title: string, ingredients: string, steps: string, category: string) => {
		const result = await client.query<{ recipe_id: number }>("INSERT INTO recipe (user_id, title, ingredients, steps, category, video_link) VALUES ($1, $2, $3, $4, $5, '{}') RETURNING recipe_id", [user_id, title, ingredients, steps, category]);
		return result.rows[0]!.recipe_id;
	};

	const admin = await addUser("Admin", "admin");
	const ani = await addUser("Ani", "user");
	const budi = await addUser("Budi", "user");

	const nasiGoreng = await addRecipe(ani, "Nasi Goreng", "Rice, egg, shallots, garlic, sweet soy sauce, chili", "Fry the shallots, garlic and chili.\nAdd the egg, then the rice.\nSeason with sweet soy sauce.", "Main course");
	const bulgogi = await addRecipe(budi, "Beef Bulgogi", "Beef, soy sauce, pear, garlic, sesame oil", "Blend the pear, garlic, soy sauce and sesame oil.\nMarinate the beef for an hour.\nGrill over high heat.", "Main course");
	await addRecipe(budi, "Banana Smoothie", "Banana, milk, honey", "Blend everything until smooth.", "Drink");

	await client.query("INSERT INTO recipe_likes (user_id, recipe_id) VALUES ($1, $4), ($2, $4), ($3, $4), ($2, $5)", [admin, ani, budi, nasiGoreng, bulgogi]);
	await client.query("INSERT INTO recipe_saves (user_id, recipe_id) VALUES ($1, $2)", [budi, nasiGoreng]);
	await client.query("INSERT INTO comments (user_id, recipe_id, comment) VALUES ($1, $2, 'So delicious!')", [budi, nasiGoreng]);
};

const main = async () => {
	if (process.env.ENV_MODE === "prod") {
		throw new Error("sample accounts have a public password, so this is disabled in production");
	}
	const client = await db.connect();
	try {
		await client.query("BEGIN");
		await seed(client);
		await client.query("COMMIT");
	} catch (error) {
		await client.query("ROLLBACK");
		throw error;
	} finally {
		client.release();
		await db.end();
	}
	console.log(`Added sample data. Log in as admin@example.com, ani@example.com or budi@example.com with "${PASSWORD}".`);
};

main().catch((error: unknown) => {
	console.error("Seeding failed:", String(error));
	process.exit(1);
});

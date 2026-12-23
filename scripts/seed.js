// Adds sample data to an empty development database. Usage: npm run seed
require("dotenv").config({ quiet: true });
const bcrypt = require("bcrypt");
const db = require("../db");

const PASSWORD = "password123";

const seed = async (client) => {
	const { rows } = await client.query("SELECT COUNT(*)::int AS total FROM users");
	if (rows[0].total > 0) {
		throw new Error("the database already has users, nothing was changed");
	}

	const hash = await bcrypt.hash(PASSWORD, 12);
	const addUser = async (name, role) => {
		const result = await client.query("INSERT INTO users (name, phone_number, email, password, role, isverified) VALUES ($1, '081200000000', $2, $3, $4, true) RETURNING user_id", [
			name,
			`${name.toLowerCase()}@example.com`,
			hash,
			role,
		]);
		return result.rows[0].user_id;
	};
	const addRecipe = async (user_id, title, ingredients) => {
		const result = await client.query("INSERT INTO recipe (user_id, title, ingredients, video_link) VALUES ($1, $2, $3, '{}') RETURNING recipe_id", [user_id, title, ingredients]);
		return result.rows[0].recipe_id;
	};

	const admin = await addUser("Admin", "admin");
	const ani = await addUser("Ani", "user");
	const budi = await addUser("Budi", "user");

	const nasiGoreng = await addRecipe(ani, "Nasi Goreng", "Rice, egg, shallots, garlic, sweet soy sauce, chili");
	const bulgogi = await addRecipe(budi, "Beef Bulgogi", "Beef, soy sauce, pear, garlic, sesame oil");
	await addRecipe(budi, "Banana Smoothie", "Banana, milk, honey");

	await client.query("INSERT INTO recipe_likes (user_id, recipe_id) VALUES ($1, $4), ($2, $4), ($3, $4), ($2, $5)", [admin, ani, budi, nasiGoreng, bulgogi]);
	await client.query("INSERT INTO recipe_saves (user_id, recipe_id) VALUES ($1, $2)", [budi, nasiGoreng]);
	await client.query("INSERT INTO comments (user_id, recipe_id, comment) VALUES ($1, $2, 'Enak sekali!')", [budi, nasiGoreng]);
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

main().catch((error) => {
	console.error("Seeding failed:", error.message || error.code);
	process.exit(1);
});

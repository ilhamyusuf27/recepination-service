import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate } from "./helpers/setup.ts";

let pg: PGlite;
beforeEach(async () => {
	pg = new PGlite();
	await pg.waitReady; // Slow to start, so it should not count towards the test's time limit.
});

const rows = async <Row>(sql: string) => (await pg.query<Row>(sql)).rows;
const pairs = async (table: string) => (await rows<{ recipe_id: number; user_id: number }>(`SELECT recipe_id, user_id FROM ${table} ORDER BY recipe_id, user_id`)).map((row) => [row.recipe_id, row.user_id]);

const addLegacyData = () =>
	pg.exec(`
		INSERT INTO users (name, phone_number, email, password) VALUES ('a', '1', 'a', 'x'), ('b', '1', 'b', 'x'), ('c', '1', 'c', 'x');
		INSERT INTO recipe (user_id, title, ingredients, likes, save) VALUES
			(1, 'normal', 'x', '{1,3}', '{2}'),
			(1, 'duplicate, deleted user and junk', 'x', '{2,2,99,undefined}', '{}'),
			(1, 'never used', 'x', NULL, NULL);
		UPDATE recipe SET save[0] = '3' WHERE title = 'never used';
	`);

describe("moving likes and saves into tables", () => {
	it("copies the data, and can be undone", async () => {
		await migrate(pg, { count: 2 });
		await addLegacyData();
		await migrate(pg);

		expect(await pairs("recipe_likes")).toEqual([[1, 1], [1, 3], [2, 2]]);
		expect(await pairs("recipe_saves")).toEqual([[1, 2], [3, 3]]);

		await migrate(pg, { direction: "down", count: 2 });
		expect(await rows("SELECT likes, save FROM recipe ORDER BY recipe_id")).toEqual([
			{ likes: ["1", "3"], save: ["2"] },
			{ likes: ["2"], save: [] },
			{ likes: [], save: ["3"] },
		]);
	});
});

it("adopts a database created before migrations existed", async () => {
	await migrate(pg, { count: 1 });
	await addLegacyData();
	await pg.exec("DROP TABLE pgmigrations");

	await migrate(pg);
	expect(await rows("SELECT name FROM users ORDER BY user_id")).toEqual([{ name: "a" }, { name: "b" }, { name: "c" }]);
	expect(await pairs("recipe_likes")).toHaveLength(3);
});

it("adds steps and room for long ingredients, and can be undone", async () => {
	await migrate(pg, { count: 3 });
	await pg.exec("INSERT INTO recipe (title, ingredients) VALUES ('a', 'salt')");
	await migrate(pg);
	await pg.exec("UPDATE recipe SET ingredients = repeat('x', 2000), steps = 'Mix'");
	await migrate(pg, { direction: "down", count: 1 });
	expect(await rows("SELECT length(ingredients) AS length FROM recipe")).toEqual([{ length: 300 }]);
});

it("can undo everything", async () => {
	await migrate(pg);
	await migrate(pg, { direction: "down", count: Infinity });
	expect(await rows("SELECT tablename FROM pg_tables WHERE schemaname = 'public'")).toEqual([{ tablename: "pgmigrations" }]);
});

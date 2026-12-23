import { beforeAll, describe, expect, it } from "vitest";
import type { Recipe } from "../src/types.ts";
import { createTestApp, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	const recipes = [
		{ title: "Fried Rice", ingredients: "Rice, egg, garlic", category: "Main course" },
		{ title: "Omelette", ingredients: "Egg, milk", category: "Breakfast" },
		{ title: "Milkshake", ingredients: "Banana, 100% cocoa" },
	];
	for (const recipe of recipes) expect((await t.api("post", "/recipes/add", ann).send(recipe)).status).toBe(200);
});

const search = (query: Record<string, string>) => t.api("get", `/recipes/search?${new URLSearchParams(query).toString()}`);
const titles = async (query: Record<string, string>) => ((await search(query)).body.result as Recipe[]).map((recipe) => recipe.title);

describe("search", () => {
	it("finds words in titles and ingredients, newest first", async () => {
		expect(await titles({ q: "MILK" })).toEqual(["Milkshake", "Omelette"]);
	});
	it("finds recipes with all of the ingredients", async () => {
		expect(await titles({ ingredients: "egg" })).toEqual(["Omelette", "Fried Rice"]);
		expect(await titles({ ingredients: "egg, garlic," })).toEqual(["Fried Rice"]);
		expect(await titles({ ingredients: "egg,banana" })).toEqual([]);
	});
	it("combines filters and ignores blank ones", async () => {
		expect(await titles({ q: "egg", category: "Breakfast" })).toEqual(["Omelette"]);
		expect(await titles({ q: "", ingredients: "", category: "" })).toHaveLength(3);
	});
	it("treats % literally", async () => {
		expect(await titles({ q: "%" })).toEqual(["Milkshake"]);
	});
	it("returns pages with the total and the author", async () => {
		const { body } = await search({ page: "2", limit: "2" });
		expect(body).toMatchObject({ total_data: 3, page: 2, limit: 2, result: [{ title: "Fried Rice", author: "ann" }] });
	});
	it("answers with an empty list when nothing matches", async () => {
		const res = await search({ q: "pizza" });
		expect(res.status).toBe(200);
		expect(res.body).toMatchObject({ total_data: 0, result: [] });
	});
	it("rejects unknown categories and repeated values", async () => {
		expect((await search({ category: "Shoes" })).status).toBe(400);
		expect((await t.api("get", "/recipes/search?ingredients=a&ingredients=b")).status).toBe(400);
	});
});

describe("categories", () => {
	it("are listed", async () => {
		expect((await t.api("get", "/categories")).body.result).toContain("Main course");
	});
	it("can be kept, changed and cleared, also with form data", async () => {
		const { recipe_id } = (await t.api("post", "/recipes/add", ann).field({ title: "Tea", ingredients: "Leaves", category: "Drink" })).body.result;
		const categoryAfter = async (data: Record<string, string>) => {
			expect((await t.api("patch", "/recipes/edit", ann).field({ recipe_id, ...data })).status).toBe(200);
			return (await t.api("get", `/recipe/id/${recipe_id}`)).body.result[0].category;
		};
		expect(await categoryAfter({ title: "Green tea" })).toBe("Drink");
		expect(await categoryAfter({ category: "Breakfast" })).toBe("Breakfast");
		expect(await categoryAfter({ category: "" })).toBeNull();
		expect((await t.api("patch", "/recipes/edit", ann).send({ recipe_id, category: "Shoes" })).status).toBe(400);
	});
});

it("profile lists return everything, or one page when a limit is given", async () => {
	const bob = await t.createUser("bob");
	const ids: number[] = [];
	for (let i = 0; i < 3; i++) ids.unshift((await t.createRecipe(bob, { likes: [bob], saves: [bob] })).recipe_id);

	const lists = {
		own: (query: string) => t.api("post", `/recipe/id${query}`).send({ user_id: bob.user_id }),
		liked: (query: string) => t.api("get", `/recipes/liked/${bob.user_id}${query}`),
		saved: (query: string) => t.api("get", `/recipes/save/${bob.user_id}${query}`),
	};
	for (const get of Object.values(lists)) {
		const idsOf = async (query: string) => {
			const { body } = await get(query);
			expect(body.total_data).toBe(3);
			return (body.result as Recipe[]).map((recipe) => recipe.recipe_id);
		};
		expect(await idsOf("")).toEqual(ids);
		expect(await idsOf("?page=2&limit=2")).toEqual(ids.slice(2));
		expect((await get("?page=3&limit=2")).status).toBe(404);
	}
});

import { beforeAll, describe, expect, it } from "vitest";
import type { Recipe } from "../src/types.ts";
import { createTestApp, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser, bob: TestUser, cat: TestUser;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	bob = await t.createUser("bob");
	cat = await t.createUser("cat");
});

describe.each([
	["like", "likes", "likes", "/recipes/liked"],
	["save", "save", "saves", "/recipes/save"],
])("%s", (action, field, option, listUrl) => {
	const everyone = () => [ann, bob, cat];
	const ids = (users: TestUser[]) => users.map((user) => String(user.user_id));
	const send = (path: string, user: TestUser, recipe_id: number, body = {}) => t.api("patch", `/recipes/${path}`, user).send({ recipe_id, ...body });
	const entries = async (recipe: Recipe): Promise<string[]> => (await t.api("get", `/recipe/id/${recipe.recipe_id}`)).body.result[0][field];

	it("adds the caller once, whatever user_id is sent", async () => {
		const recipe = await t.createRecipe(ann);
		expect((await send(action, bob, recipe.recipe_id, { user_id: ann.user_id })).status).toBe(200);
		expect((await send(action, bob, recipe.recipe_id)).status).toBe(400);
		expect(await entries(recipe)).toEqual(ids([bob]));
		expect((await t.api("get", `${listUrl}/${bob.user_id}`)).body.result.map((row: Recipe) => row.recipe_id)).toContain(recipe.recipe_id);
	});
	it.each(["", "-detail"])("un-%s removes only the caller's entry", async (suffix) => {
		const recipe = await t.createRecipe(ann, { [option]: everyone() });
		expect((await send(`un-${action}${suffix}`, bob, recipe.recipe_id)).status).toBe(200);
		expect(await entries(recipe)).toEqual(ids([ann, cat]));
	});
	it("returns one recipe on the detail route", async () => {
		const recipe = await t.createRecipe(ann);
		const res = await send(`${action}-detail`, bob, recipe.recipe_id);
		expect(res.body.result.map((row: Recipe) => row.recipe_id)).toEqual([recipe.recipe_id]);
	});
	it("keeps simultaneous entries", async () => {
		const recipe = await t.createRecipe(ann);
		await Promise.all(everyone().map((user) => send(action, user, recipe.recipe_id)));
		expect((await entries(recipe)).sort()).toEqual(ids(everyone()).sort());
	});
	it("is an empty list, not null, on a new recipe", async () => {
		expect(await entries(await t.createRecipe(ann))).toEqual([]);
	});
	it("returns 404 for an unknown recipe", async () => {
		expect((await send(action, bob, 999)).status).toBe(404);
	});
});

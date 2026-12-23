import { beforeAll, describe, expect, it } from "vitest";
import { createTestApp } from "./helpers/setup.mjs";

let t, ann, bob, cat;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	bob = await t.createUser("bob");
	cat = await t.createUser("cat");
});

describe.each([
	["like", "likes", "/recipes/liked"],
	["save", "save", "/recipes/save"],
])("%s", (action, column, listUrl) => {
	const everyone = () => [ann, bob, cat].map((user) => String(user.user_id));
	const send = (path, user, recipe_id, body = {}) => t.api("patch", `/recipes/${path}`, user).send({ recipe_id, ...body });
	const entries = async (recipe) => (await t.one(`SELECT ${column} AS v FROM recipe WHERE recipe_id = $1`, [recipe.recipe_id])).v;

	it("adds the caller once, whatever user_id is sent", async () => {
		const recipe = await t.createRecipe(ann);
		expect((await send(action, bob, recipe.recipe_id, { user_id: ann.user_id })).status).toBe(200);
		expect((await send(action, bob, recipe.recipe_id)).status).toBe(400);
		expect(await entries(recipe)).toEqual([String(bob.user_id)]);
		expect((await t.api("get", `${listUrl}/${bob.user_id}`)).body.result.map((row) => row.recipe_id)).toContain(recipe.recipe_id);
	});
	it.each(["", "-detail"])("un-%s removes only the caller's entry", async (suffix) => {
		const recipe = await t.createRecipe(ann, { [column]: everyone() });
		expect((await send(`un-${action}${suffix}`, bob, recipe.recipe_id)).status).toBe(200);
		expect(await entries(recipe)).toEqual([String(ann.user_id), String(cat.user_id)]);
	});
	it("returns one recipe on the detail route", async () => {
		const recipe = await t.createRecipe(ann);
		const res = await send(`${action}-detail`, bob, recipe.recipe_id);
		expect(res.body.result.map((row) => row.recipe_id)).toEqual([recipe.recipe_id]);
	});
	it("keeps simultaneous entries", async () => {
		const recipe = await t.createRecipe(ann);
		await Promise.all([ann, bob, cat].map((user) => send(action, user, recipe.recipe_id)));
		expect((await entries(recipe)).sort()).toEqual(everyone().sort());
	});
	it("returns 404 for an unknown recipe", async () => {
		expect((await send(action, bob, 999)).status).toBe(404);
	});
});

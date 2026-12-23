import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Recipe } from "../src/types.ts";
import { createTestApp, UPLOADED_URL, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser, bob: TestUser, admin: TestUser;
let recipe: Recipe;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	bob = await t.createUser("bob");
	admin = await t.createUser("admin", { role: "admin" });
});
beforeEach(async () => {
	recipe = await t.createRecipe(ann);
});

const find = (id: number) => t.one<Recipe | undefined>("SELECT * FROM recipe WHERE recipe_id = $1", [id]);

describe("reading", () => {
	it("supports pages, single recipes, search and popularity", async () => {
		const popular = await t.createRecipe(bob, { likes: [ann, bob] });
		const page = await t.api("get", "/recipes?page=1&limit=1");
		expect(page.body.result).toHaveLength(1);
		expect(page.body.total_data).toBe((await t.api("get", "/recipes/all")).body.result.length);
		expect(page.body.total_data).toBeGreaterThan(1);
		expect((await t.api("get", `/recipe/id/${recipe.recipe_id}`)).body.result[0]).toMatchObject({ title: "Soup", author: "ann" });
		expect((await t.api("get", "/recipes/find/SOU")).body[0].title).toBe("Soup");
		expect((await t.api("get", "/recipes/popular")).body.result[0].recipe_id).toBe(popular.recipe_id);
		expect((await t.api("post", "/recipe/id").send({ user_id: bob.user_id })).body.result).toHaveLength(1);
	});
	it("searches for % and _ literally", async () => {
		expect((await t.api("get", "/recipes/find/%25")).status).toBe(404);
	});
	it("returns whole popular and trending lists, or one page when a limit is given", async () => {
		const total = (await t.api("get", "/recipes/all")).body.total_data;
		for (const url of ["/recipes/popular", "/recipe/trending"]) {
			const all = (await t.api("get", url)).body;
			expect(all.result).toHaveLength(total);
			const page = (await t.api("get", `${url}?page=2&limit=1`)).body;
			expect(page.result).toEqual([all.result[1]]);
			expect(page.total_data ?? page.totel_data).toBe(total);
			expect((await t.api("get", `${url}?limit=0`)).status).toBe(400);
		}
	});
	it("rejects invalid pages", async () => {
		for (const query of ["page=0", "limit=-1", "limit=1000", "page=abc"]) {
			expect((await t.api("get", `/recipes?${query}`)).status).toBe(400);
		}
	});
	it("handles unknown and invalid ids", async () => {
		expect((await t.api("get", "/recipe/id/999")).status).toBe(404);
		expect((await t.api("get", "/recipe/id/abc")).status).toBe(400);
	});
});

describe("adding", () => {
	it("makes the caller the owner", async () => {
		const res = await t
			.api("post", "/recipes/add", bob)
			.field({ user_id: ann.user_id, title: "Egg", ingredients: "Egg", video_link: "{a,b}" })
			.attach("recipe_images", Buffer.from("x"), "egg.png");
		expect(res.status).toBe(200);
		expect(res.body.result).toMatchObject({ user_id: bob.user_id, recipe_images: UPLOADED_URL, video_link: ["a", "b"] });
	});
});

describe("adding with invalid data", () => {
	const add = (data: object) => t.api("post", "/recipes/add", bob).send({ title: "Egg", ingredients: "Egg", ...data });

	it("is refused", async () => {
		expect((await add({ title: "" })).body.message).toBe("Title is required");
		expect((await add({ title: "a".repeat(151) })).status).toBe(400);
		expect((await add({ ingredients: "a".repeat(2001) })).status).toBe(400);
	});
	it("accepts empty video fields, as sent by the frontend form", async () => {
		expect((await add({ video_link: "{}" })).body.result.video_link).toEqual([]);
		expect((await add({ video_link: "{a,,b}" })).body.result.video_link).toEqual(["a", "b"]);
		expect((await add({})).status).toBe(200);
	});
});

describe("steps", () => {
	it("can be added, kept, changed and cleared", async () => {
		const { recipe_id } = (await t.api("post", "/recipes/add", ann).send({ title: "Egg", ingredients: "Egg", steps: " Boil it " })).body.result;
		const stepsAfter = async (data: object) => {
			expect((await t.api("patch", "/recipes/edit", ann).send({ recipe_id, ...data })).status).toBe(200);
			return (await find(recipe_id))?.steps;
		};
		expect(await stepsAfter({ title: "Eggs" })).toBe("Boil it");
		expect(await stepsAfter({ steps: "Fry it" })).toBe("Fry it");
		expect(await stepsAfter({ steps: "" })).toBeNull();
	});
	it("are optional and limited", async () => {
		expect((await t.api("post", "/recipes/add", ann).send({ title: "Egg", ingredients: "Egg" })).body.result.steps).toBeNull();
		expect((await t.api("post", "/recipes/add", ann).send({ title: "Egg", ingredients: "Egg", steps: "a".repeat(10001) })).status).toBe(400);
	});
});

describe("editing", () => {
	const edit = (user: TestUser, data: object) => t.api("patch", "/recipes/edit", user).field({ recipe_id: recipe.recipe_id, ...data });

	it("works without a new image and keeps other fields", async () => {
		expect((await edit(ann, { title: "Stew" })).status).toBe(200);
		expect(await find(recipe.recipe_id)).toMatchObject({ title: "Stew", ingredients: "Water", video_link: ["video"] });
	});
	it("replaces the image", async () => {
		expect((await edit(ann, {}).attach("recipe_images", Buffer.from("x"), "a.png")).status).toBe(200);
		expect((await find(recipe.recipe_id))?.recipe_images).toBe(UPLOADED_URL);
	});
	it("is refused to others but allowed for admins", async () => {
		expect((await edit(bob, { title: "Hacked" })).status).toBe(403);
		expect((await find(recipe.recipe_id))?.title).toBe("Soup");
		expect((await edit(admin, { title: "Moderated" })).status).toBe(200);
	});
});

describe("deleting", () => {
	const remove = (user: TestUser, id = recipe.recipe_id) => t.api("delete", `/delete/recipe/${id}`, user);

	it("is allowed for the owner and admins only", async () => {
		expect((await remove(bob)).status).toBe(403);
		expect((await remove(ann)).status).toBe(200);
		expect(await find(recipe.recipe_id)).toBeUndefined();
		const other = await t.createRecipe(ann);
		expect((await remove(admin, other.recipe_id)).status).toBe(200);
	});
	it("returns 404 for an unknown recipe", async () => {
		expect((await remove(ann, 999)).status).toBe(404);
	});
});

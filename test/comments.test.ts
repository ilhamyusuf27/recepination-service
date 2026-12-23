import { beforeAll, beforeEach, expect, it } from "vitest";
import type { Comment, Recipe } from "../src/types.ts";
import { createTestApp, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser, bob: TestUser, admin: TestUser;
let recipe: Recipe;
let comment: Comment;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	bob = await t.createUser("bob");
	admin = await t.createUser("admin", { role: "admin" });
});
beforeEach(async () => {
	recipe = await t.createRecipe(ann);
	comment = await t.createComment(ann, recipe);
});

const find = () => t.one<Comment | undefined>("SELECT * FROM comments WHERE comment_id = $1", [comment.comment_id]);
const edit = (user: TestUser, text: string) => t.api("patch", "/recipe/comment/edit", user).send({ comment_id: comment.comment_id, comment: text });
const remove = (user: TestUser) => t.api("delete", "/recipe/comment/delete", user).send({ comment_id: comment.comment_id });

it("adds a comment as the caller", async () => {
	const res = await t.api("post", `/recipe/comments/${recipe.recipe_id}`, bob).send({ comment: "Yum", user_id: ann.user_id });
	expect(res.status).toBe(200);
	expect(res.body.result.find((row: Comment) => row.comment === "Yum")).toMatchObject({ user_id: bob.user_id, author: "bob" });
});
it("rejects blank comments and unknown recipes", async () => {
	const add = (id: number, text: string) => t.api("post", `/recipe/comments/${id}`, bob).send({ comment: text });
	expect((await add(recipe.recipe_id, "  ")).status).toBe(400);
	expect((await add(999, "Yum")).status).toBe(404);
});
it("lists the comments of a recipe", async () => {
	expect((await t.api("get", `/get-comment/${recipe.recipe_id}`)).body).toMatchObject({ totalData: 1, result: [{ author: "ann" }] });
});
it("lets only the author or an admin edit", async () => {
	expect((await edit(bob, "Hacked")).status).toBe(403);
	expect((await find())?.comment).toBe("Nice");
	expect((await edit(ann, "Better")).status).toBe(200);
	const edited = (await find())!;
	expect(edited.comment).toBe("Better");
	expect(edited.updated_at.getTime()).toBeGreaterThan(edited.created_at.getTime());
	expect((await edit(admin, "Moderated")).status).toBe(200);
});
it("lets only the author or an admin delete", async () => {
	expect((await remove(bob)).status).toBe(403);
	expect(await find()).toBeDefined();
	expect((await remove(admin)).status).toBe(200);
	expect(await find()).toBeUndefined();
});

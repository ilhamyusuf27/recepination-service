import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { createTestApp, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
});
afterEach(() => vi.restoreAllMocks());

const upload = () => t.api("patch", "/users/upload", ann).attach("photo_profil", Buffer.from("x"), "a.png");

it("hides the details of unexpected errors", async () => {
	vi.spyOn(t.db, "query").mockRejectedValue(new Error("secret table name"));
	const res = await t.api("get", "/recipes");
	expect(res.status).toBe(500);
	expect(res.body).toEqual({ message: "Internal server error" });
});
it("rejects malformed JSON, readable for the frontend", async () => {
	const res = await t.api("post", "/login").set("Content-Type", "application/json").set("Origin", "http://localhost:3000").send("{oops");
	expect(res.status).toBe(400);
	expect(res.body).toEqual({ message: "Invalid JSON" });
	expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
});
it("separates a bad image from a Cloudinary outage", async () => {
	// Cloudinary rejects with plain objects, not errors.
	const spy = vi.spyOn(t.cloudinary.uploader, "upload");
	spy.mockRejectedValueOnce({ http_code: 400, message: "Invalid image file" });
	expect((await upload()).status).toBe(400);
	spy.mockRejectedValueOnce({ http_code: 500, message: "down" });
	expect((await upload()).status).toBe(502);
});

import { beforeAll, describe, expect, it } from "vitest";
import type { UserRow } from "../src/types.ts";
import { createTestApp, PASSWORD, UPLOADED_URL, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser, bob: TestUser, admin: TestUser;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	bob = await t.createUser("bob");
	admin = await t.createUser("admin", { role: "admin" });
});

const find = (user: TestUser) => t.one<UserRow | undefined>("SELECT * FROM users WHERE user_id = $1", [user.user_id]);
const png = Buffer.from("fake image");

describe("public profiles", () => {
	it("show only id, name and photo", async () => {
		const profile = { user_id: ann.user_id, name: "ann", photo_profil: null };
		const list = await t.api("get", "/users?page=1&limit=2");
		expect(list.body).toMatchObject({ total_data: 3, page: 1, limit: 2 });
		expect(list.body.result).toHaveLength(2);
		expect(list.body.result[0]).toEqual(profile);
		expect((await t.api("get", `/users/${ann.user_id}`)).body.result).toEqual([profile]);
	});
	it("handle unknown and invalid ids", async () => {
		expect((await t.api("get", "/users/999")).status).toBe(404);
		expect((await t.api("get", "/users/abc")).status).toBe(400);
		expect((await t.api("get", "/users/99999999999")).status).toBe(400);
	});
});

describe("your own profile", () => {
	it("includes contact details but no secrets", async () => {
		const res = await t.api("get", "/users/me", ann);
		expect(res.body.result).toEqual([{ user_id: ann.user_id, name: "ann", phone_number: "0812", email: ann.email, photo_profil: null, isverified: true, role: "user" }]);
	});
	it("requires a login", async () => {
		expect((await t.api("get", "/users/me")).status).toBe(401);
	});
});

describe("profile updates", () => {
	it("only change the caller, whatever user_id is sent", async () => {
		const res = await t.api("patch", "/users/update", bob).field("user_id", ann.user_id).field("name", "bobby");
		expect(res.status).toBe(200);
		expect((await find(ann))?.name).toBe("ann");
		expect(await find(bob)).toMatchObject({ name: "bobby", email: bob.email });
	});
	it("ignore blank fields and reject invalid or used emails", async () => {
		const update = (data: object) => t.api("patch", "/users/update", ann).send(data);
		expect((await update({ name: "", phone_number: " " })).status).toBe(200);
		expect(await find(ann)).toMatchObject({ name: "ann", phone_number: "0812" });
		expect((await update({ email: "nope" })).status).toBe(400);
		expect((await update({ email: bob.email, current_password: PASSWORD })).status).toBe(409);
	});
	it("keep the demo account's email", async () => {
		const demo = await t.createUser("demo");
		const update = (data: object) => t.api("patch", "/users/update", demo).send(data);
		expect((await update({ email: "mine@mail.test" })).status).toBe(403);
		expect((await update({ email: demo.email, name: "Demo cook" })).status).toBe(200);
		expect(await find(demo)).toMatchObject({ email: demo.email, name: "Demo cook" });
	});
	it("store the uploaded photo's Cloudinary URL", async () => {
		const res = await t.api("patch", "/users/upload", bob).attach("photo_profil", png, "me.png");
		expect(res.status).toBe(200);
		expect((await find(bob))?.photo_profil).toBe(UPLOADED_URL);
	});
	it("reject missing, oversized and non-image files", async () => {
		const upload = (file: Buffer, name: string) => t.api("patch", "/users/upload", bob).attach("photo_profil", file, name);
		expect((await t.api("patch", "/users/upload", bob)).status).toBe(400);
		const large = await upload(Buffer.alloc(1_000_001), "big.png");
		expect(large.status).toBe(400);
		expect(large.body.message).toMatch(/too large/);
		expect((await upload(png, "notes.txt")).status).toBe(400);
	});
});

describe("deleting users", () => {
	const remove = (caller: TestUser, target: TestUser) => t.api("delete", "/users/delete", caller).send({ user_id: target.user_id });

	it("is refused to regular users, even for an admin's id", async () => {
		expect((await remove(bob, admin)).status).toBe(403);
		expect(await find(admin)).toBeDefined();
	});
	it("is allowed for admins", async () => {
		expect((await remove(admin, bob)).status).toBe(200);
		expect(await find(bob)).toBeUndefined();
	});
});

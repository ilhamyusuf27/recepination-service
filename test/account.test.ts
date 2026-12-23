import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { UserRow } from "../src/types.ts";
import { createTestApp, PASSWORD, type TestApp, type TestUser } from "./helpers/setup.ts";

const FRONTEND = "http://localhost:3000";
const NEW = "new-password";
const NEW_PASSWORDS = { password: NEW, rePassword: NEW };

let t: TestApp;
let ann: TestUser;
let count = 0;
beforeAll(async () => {
	t = await createTestApp();
});
// A new user per test, because the rate limits count per user and email.
beforeEach(async () => {
	ann = await t.createUser(`ann${++count}`);
	t.mails.length = 0;
});

const find = (user: UserRow) => t.one<UserRow | undefined>("SELECT * FROM users WHERE user_id = $1", [user.user_id]);
const login = (email: string, password = PASSWORD) => t.api("post", "/login").send({ email, password });
const refresh = (token: string) => t.api("get", "/refresh-token", token);
const lastLink = () => {
	const html = t.mails.at(-1)?.mail.html ?? "";
	return new URL((/href='([^']+)'/.exec(html)?.[1] ?? "").replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code))));
};
const open = (link: URL) => t.api("get", link.pathname + link.search);

describe("forgot password", () => {
	const forgot = (email: string, redirect_to: string | undefined = FRONTEND) => t.api("post", "/forgot-password").send({ email, redirect_to });
	const reset = (token: string | null, data: object = NEW_PASSWORDS) => t.api("post", "/reset-password").send({ token, ...data });

	it("emails a link to the frontend that works once and ends all sessions", async () => {
		const { refresh_token } = (await login(ann.email)).body;
		expect((await forgot(ann.email)).status).toBe(200);
		expect(t.mails[0]?.mail.to).toBe(ann.email);
		const link = lastLink();
		expect(link.origin + link.pathname).toBe(`${FRONTEND}/reset-password`);
		const token = link.searchParams.get("token");

		expect((await reset(token, { password: "short", rePassword: "short" })).status).toBe(400);
		expect((await reset(token, { password: NEW, rePassword: "different" })).status).toBe(400);
		expect((await reset(token)).status).toBe(200);
		expect((await reset(token)).status).toBe(400);
		expect((await login(ann.email)).status).toBe(401);
		expect((await login(ann.email, NEW)).status).toBe(200);
		expect((await refresh(refresh_token)).status).toBe(401);
	});
	it("answers the same for an unknown email and the demo account, without sending anything", async () => {
		const demo = await t.createUser("demo");
		const known = await forgot(ann.email);
		t.mails.length = 0;
		for (const email of ["nobody@mail.test", demo.email]) {
			const res = await forgot(email);
			expect(res.status).toBe(200);
			expect(res.body).toEqual(known.body);
		}
		expect(t.mails).toHaveLength(0);
	});
	it("only accepts the latest link, within an hour, and changes nobody else", async () => {
		const bob = await t.createUser(`bob${count}`);
		await forgot(ann.email);
		const first = lastLink().searchParams.get("token");
		await forgot(ann.email);
		const second = lastLink().searchParams.get("token");
		expect((await reset(first)).status).toBe(400);
		await t.one("UPDATE account_tokens SET expires_at = now() - interval '1 second' WHERE user_id = $1", [ann.user_id]);
		expect((await reset(second)).status).toBe(400);
		expect((await find(bob))?.password).toBe(bob.password);
	});
	it("only links to our own frontends", async () => {
		expect((await forgot(ann.email, "https://evil.example")).status).toBe(400);
		expect((await t.api("post", "/forgot-password").send({ email: ann.email })).status).toBe(400);
	});
	it("also verifies the address", async () => {
		const eve = await t.createUser("eve", { isverified: false });
		await forgot(eve.email);
		await reset(lastLink().searchParams.get("token"));
		expect((await login(eve.email, NEW)).status).toBe(200);
	});
	it("is limited per email", async () => {
		const statuses = [];
		for (let i = 0; i < 6; i++) statuses.push((await forgot(ann.email)).status);
		expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
	});
});

describe("changing the password", () => {
	const change = (data: object, user = ann) => t.api("patch", "/users/password", user).send({ current_password: PASSWORD, ...NEW_PASSWORDS, ...data });

	it("ends other sessions and returns a new one", async () => {
		const { refresh_token } = (await login(ann.email)).body;
		const res = await change({});
		expect(res.status).toBe(200);
		expect((await refresh(refresh_token)).status).toBe(401);
		expect((await t.api("get", "/users/me", res.body.token as string)).status).toBe(200);
		expect((await refresh(res.body.refresh_token)).status).toBe(200);
		expect((await login(ann.email, NEW)).status).toBe(200);
	});
	it("needs the current password and matching new ones", async () => {
		expect((await change({ current_password: "wrong" })).status).toBe(403);
		expect((await change({ current_password: undefined })).status).toBe(400);
		expect((await change({ rePassword: "different" })).status).toBe(400);
		expect((await t.api("patch", "/users/password").send({})).status).toBe(401);
		expect((await find(ann))?.password).toBe(ann.password);
	});
	it("cannot be used to guess the password", async () => {
		for (let i = 0; i < 10; i++) expect((await change({ current_password: "wrong" })).status).toBe(403);
		expect((await change({})).status).toBe(429);
	});
	it("is refused for the demo account", async () => {
		const demo = await t.one<UserRow>("SELECT * FROM users WHERE email = 'demo@mail.test'");
		expect((await change({}, { ...demo, token: t.tokenFor(demo) })).status).toBe(403);
	});
});

describe("resending the verification email", () => {
	const resend = (email: string) => t.api("post", "/resend-verification").send({ email, redirect_to: FRONTEND });

	it("sends a working link, and earlier links keep working", async () => {
		const eve = await t.createUser(`eve${count}`, { isverified: false });
		expect((await resend(eve.email)).status).toBe(200);
		const first = lastLink();
		await resend(eve.email);
		expect(t.mails).toHaveLength(2);
		expect(lastLink().href).toBe(first.href);
		expect((await open(first)).headers.location).toBe(`${FRONTEND}/login?verified=true`);
		expect((await login(eve.email)).status).toBe(200);
	});
	it("answers the same for unknown and verified emails, without sending anything", async () => {
		const [unknown, verified] = [await resend("nobody2@mail.test"), await resend(ann.email)];
		expect(unknown.status).toBe(200);
		expect(unknown.body).toEqual(verified.body);
		expect(t.mails).toHaveLength(0);
	});
});

describe("changing the email", () => {
	const update = (data: object) => t.api("patch", "/users/update", ann).send({ current_password: PASSWORD, redirect_to: FRONTEND, ...data });

	it("saves the rest at once, but the address only after its link is opened", async () => {
		const email = `new${count}@mail.test`;
		const res = await update({ name: "Anna", email });
		expect(res.status).toBe(200);
		expect(res.body.pending_email).toBe(email);
		expect(await find(ann)).toMatchObject({ name: "Anna", email: ann.email });
		expect(t.mails[0]?.mail.to).toBe(email);

		expect((await open(lastLink())).headers.location).toBe(`${FRONTEND}/email-changed?success=true`);
		expect((await find(ann))?.email).toBe(email);
		expect((await open(lastLink())).headers.location).toBe(`${FRONTEND}/email-changed?success=false`);
	});
	it("needs the current password, but only when the email really changes", async () => {
		expect((await update({ email: "x@mail.test", current_password: "" })).status).toBe(400);
		expect((await update({ email: "x@mail.test", current_password: "wrong" })).status).toBe(403);
		expect((await update({ email: ann.email, current_password: "" })).status).toBe(200);
		expect(t.mails).toHaveLength(0);
	});
	it("fails if someone else took the address in the meantime", async () => {
		await update({ email: `taken${count}@mail.test` });
		await t.createUser(`taken${count}`);
		expect((await open(lastLink())).headers.location).toBe(`${FRONTEND}/email-changed?success=false`);
		expect((await find(ann))?.email).toBe(ann.email);
	});
	it("cancels password reset links sent to the old address", async () => {
		await t.api("post", "/forgot-password").send({ email: ann.email, redirect_to: FRONTEND });
		const token = lastLink().searchParams.get("token");
		await update({ email: `moved${count}@mail.test` });
		await open(lastLink());
		expect((await t.api("post", "/reset-password").send({ token, ...NEW_PASSWORDS })).status).toBe(400);
	});
	it("limits the emails, but not other updates", async () => {
		for (let i = 0; i < 8; i++) expect((await update({ name: "Ann" })).status).toBe(200);
		for (let i = 0; i < 5; i++) expect((await update({ email: `many${i}@mail.test` })).status).toBe(200);
		expect((await update({ email: "many6@mail.test" })).status).toBe(429);
		expect(t.mails).toHaveLength(5);
	});
});

describe("deleting your own account", () => {
	const remove = (user: TestUser, current_password: string) => t.api("delete", "/users/me", user).send({ current_password });

	it("needs the password and removes only your own data", async () => {
		const bob = await t.createUser(`bob${count}`);
		const mine = await t.createRecipe(ann);
		const other = await t.createRecipe(bob, { likes: [ann] });
		await t.createComment(ann, other);
		expect((await remove(ann, "wrong")).status).toBe(403);
		expect(await find(ann)).toBeDefined();

		expect((await remove(ann, PASSWORD)).status).toBe(200);
		expect(await find(ann)).toBeUndefined();
		expect(await find(bob)).toBeDefined();
		expect((await t.api("get", `/recipe/id/${mine.recipe_id}`)).status).toBe(404);
		expect((await t.api("get", `/recipe/id/${other.recipe_id}`)).body.result[0].likes).toEqual([]);
		expect((await t.api("get", "/users/me", ann)).status).toBe(404);
	});
	it("is refused for the demo account", async () => {
		const demo = await t.one<UserRow>("SELECT * FROM users WHERE email = 'demo@mail.test'");
		expect((await remove({ ...demo, token: t.tokenFor(demo) }, PASSWORD)).status).toBe(403);
		expect(await find(demo)).toBeDefined();
	});
});

import { beforeAll, describe, expect, it } from "vitest";
import { createTestApp, PASSWORD, type TestApp, type TestUser } from "./helpers/setup.ts";

let t: TestApp;
let ann: TestUser, bob: TestUser;
beforeAll(async () => {
	t = await createTestApp();
	ann = await t.createUser("ann");
	bob = await t.createUser("bob");
	await t.createUser("unverified", { isverified: false });
});

const login = (email: string, password = PASSWORD) => t.api("post", "/login").send({ email, password });
const expectNoSecrets = (body: unknown) => expect(JSON.stringify(body)).not.toMatch(/"password"|email_token|\$2b\$/);

describe("access tokens", () => {
	const like = (token?: string) => t.api("patch", "/recipes/like", token).send({ recipe_id: 1 });

	it("are required", async () => {
		expect((await like()).status).toBe(401);
	});
	it("are rejected once expired", async () => {
		expect((await like(t.tokenFor(ann, { expiresIn: -10 }))).status).toBe(401);
	});
	it("are rejected with a wrong signature", async () => {
		expect((await like(t.tokenFor(ann, {}, "other-secret"))).status).toBe(401);
	});
});

describe("login", () => {
	it("returns tokens and the profile", async () => {
		const res = await login(ann.email);
		expect(res.status).toBe(200);
		expect(res.body).toMatchObject({ token: expect.any(String), refresh_token: expect.any(String), data: { user_id: ann.user_id, name: "ann", email_user: ann.email } });
		expectNoSecrets(res.body);
	});
	it("answers the same for an unknown email and a wrong password", async () => {
		const unknown = await login("nobody@mail.test");
		const wrong = await login(ann.email, "wrong");
		expect(unknown.status).toBe(401);
		expect(wrong.status).toBe(401);
		expect(unknown.body).toEqual(wrong.body);
	});
	it("is blocked until the email is verified", async () => {
		const res = await login("unverified@mail.test");
		expect(res.status).toBe(401);
		expect(res.body.message).toMatch(/verify your email/);
	});
	it("upgrades password hashes made with another cost", async () => {
		const cid = await t.createUser("cid");
		expect((await login(cid.email)).status).toBe(200);
		const { password } = await t.one<{ password: string }>("SELECT password FROM users WHERE user_id = $1", [cid.user_id]);
		expect(password).toMatch(/^\$2b\$12\$/);
		expect((await login(cid.email)).status).toBe(200);
	});
	it("does not crash without a body", async () => {
		expect((await t.api("post", "/login")).status).toBe(400);
	});
	it("limits failures per email without locking out others", async () => {
		const statuses = [];
		for (let i = 0; i < 11; i++) statuses.push((await login(bob.email, "wrong")).status);
		expect(statuses.slice(0, 10)).toEqual(Array(10).fill(401));
		expect(statuses[10]).toBe(429);
		expect((await login(ann.email)).status).toBe(200);
	});
});

describe("refresh tokens", () => {
	const refresh = (token: string) => t.api("get", "/refresh-token", token);

	it("work once and are replaced", async () => {
		const { refresh_token } = (await login(ann.email)).body;
		const res = await refresh(refresh_token);
		expect(res.status).toBe(200);
		expect((await refresh(refresh_token)).status).toBe(401);
		expect((await refresh(res.body.refresh_token)).status).toBe(200);
	});
	it("cannot be swapped for an access token", async () => {
		expect((await refresh(ann.token)).status).toBe(401);
	});
	it("are revoked by logout", async () => {
		const { refresh_token } = (await login(ann.email)).body;
		expect((await t.api("post", "/logout", refresh_token)).status).toBe(200);
		expect((await refresh(refresh_token)).status).toBe(401);
	});
	it("expire", async () => {
		const { refresh_token } = (await login(ann.email)).body;
		await t.one("UPDATE refresh_tokens SET expires_at = now() - interval '1 second' RETURNING 1");
		expect((await refresh(refresh_token)).status).toBe(401);
	});
});

describe("registration", () => {
	const form = { name: "<b>Eve</b>", phone_number: "1", email: "eve@mail.test", password: PASSWORD, rePassword: PASSWORD };
	const register = (data: object = {}) => t.api("post", "/registration").set("Host", "evil.example").send({ ...form, ...data });

	it("sends a safe verification email whose link activates the account", async () => {
		const res = await register();
		expect(res.status).toBe(200);
		expectNoSecrets(res.body);

		const { mail, options } = t.mails[0]!;
		expect(options.tls).toBeUndefined();
		expect(mail.to).toBe(form.email);
		expect(mail.html).not.toContain("<b>Eve");
		const link = mail.html.match(/href='https:\/\/api\.example(\/user\/verify-email\?token=\w+)'/)![1]!;

		expect((await login(form.email)).status).toBe(401);
		const verified = await t.api("get", link);
		expect(verified.status).toBe(200);
		expectNoSecrets(verified.body);
		expect((await login(form.email)).status).toBe(200);
		expect((await t.api("get", link)).status).toBe(400);
	});
	it("rejects a used email, a short password and a mismatch", async () => {
		expect((await register({ email: ann.email })).status).toBe(409);
		expect((await register({ password: "short", rePassword: "short" })).status).toBe(400);
		expect((await register({ rePassword: "different1" })).body.message).toMatch(/must be the same/);
	});
	it("rejects an invalid email, blank fields and passwords bcrypt would cut off", async () => {
		const res = await register({ name: "  ", email: "not-an-email" });
		expect(res.status).toBe(400);
		expect(res.body.errors.map((error: { field: string }) => error.field)).toEqual(["name", "email"]);
		expect((await register({ password: "a".repeat(73), rePassword: "a".repeat(73) })).status).toBe(400);
	});
	it("rejects verification without a token", async () => {
		expect((await t.api("get", "/user/verify-email")).status).toBe(400);
	});
});

describe("returning to the frontend after verification", () => {
	const FRONTEND = "http://localhost:3000";
	const register = (email: string, redirect_to: string) => t.api("post", "/registration").send({ name: "dee", phone_number: "1", email, password: PASSWORD, rePassword: PASSWORD, redirect_to });

	it("redirects with the result, also when the link is used twice", async () => {
		expect((await register("dee@mail.test", FRONTEND)).status).toBe(200);
		const html = t.mails.at(-1)?.mail.html ?? "";
		const link = new URL((/href='([^']+)'/.exec(html)?.[1] ?? "").replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code))));
		const open = () => t.api("get", link.pathname + link.search);
		expect((await open()).headers.location).toBe(`${FRONTEND}/login?verified=true`);
		expect((await open()).headers.location).toBe(`${FRONTEND}/login?verified=false`);
		expect((await login("dee@mail.test")).status).toBe(200);
	});
	it("only accepts our own frontends", async () => {
		expect((await register("eve@mail.test", "https://evil.example")).status).toBe(400);
		expect((await t.api("get", "/user/verify-email?token=x&redirect_to=https://evil.example")).status).toBe(400);
	});
});

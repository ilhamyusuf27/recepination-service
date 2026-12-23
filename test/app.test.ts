import { beforeAll, expect, it } from "vitest";
import { createTestApp, type TestApp } from "./helpers/setup.ts";

let t: TestApp;
beforeAll(async () => {
	t = await createTestApp();
	await t.createUser("ann");
});

it("returns 404 for unknown routes", async () => {
	const res = await t.api("get", "/nope/at/all");
	expect(res.status).toBe(404);
	expect(res.body).toEqual({ message: "Route not found" });
});
it.each([
	["http://localhost:3000", true],
	["https://recipenation.vercel.app", true],
	["https://evil.example", false],
])("CORS: %s allowed is %s", async (origin, allowed) => {
	const res = await t.api("get", "/users").set("Origin", origin);
	expect(res.headers["access-control-allow-origin"]).toBe(allowed ? origin : undefined);
});
it("sends security headers", async () => {
	const { headers } = await t.api("get", "/users");
	expect(headers["x-powered-by"]).toBeUndefined();
	expect(headers["x-content-type-options"]).toBe("nosniff");
	expect(headers["cross-origin-resource-policy"]).toBeUndefined();
});

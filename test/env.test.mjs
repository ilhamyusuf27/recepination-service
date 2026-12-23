import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const file = fileURLToPath(new URL("../config/env.js", import.meta.url));

const load = (env) => {
	const code = `try { console.log(JSON.stringify(require(process.argv[1]))) } catch (error) { console.log(error.message) }`;
	return spawnSync(process.execPath, ["-e", code, file], { env, encoding: "utf8" }).stdout;
};

it("fills in defaults, also for empty values", () => {
	expect(JSON.parse(load({ SECRET_KEY: "x", PORT: "", BASE_URL: "" }))).toMatchObject({ PORT: 8000, ENV_MODE: "dev", BASE_URL: "http://localhost:8000" });
});
it("names every invalid setting", () => {
	const output = load({ PORT: "abc", ENV_MODE: "production" });
	for (const name of ["PORT", "ENV_MODE", "SECRET_KEY"]) expect(output).toContain(`${name}:`);
});
it("requires more in production", () => {
	const output = load({ ENV_MODE: "prod", SECRET_KEY: "short" });
	for (const name of ["BASE_URL", "CLOUD_NAME", "EMAIL", "SECRET_KEY"]) expect(output).toContain(`${name}:`);
});

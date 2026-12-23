import { z } from "zod";

// An empty value in .env counts as not set.
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema);

const schema = z
	.object({
		PORT: optional(z.coerce.number().int().min(1).max(65535).default(8000)),
		ENV_MODE: optional(z.enum(["dev", "prod"]).default("dev")),
		LOG_LEVEL: optional(z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info")),
		SECRET_KEY: optional(z.string()),
		BASE_URL: optional(z.url().optional()),
		CORS_ORIGIN: optional(z.string().default("http://localhost:3000,https://recipenation.vercel.app")),
		TRUST_PROXY: optional(z.coerce.number().int().min(0).default(0)),
		CLOUD_NAME: optional(z.string().optional()),
		CLOUD_KEY: optional(z.string().optional()),
		CLOUD_SECRET: optional(z.string().optional()),
		EMAIL: optional(z.email().optional()),
		PASS_EMAIL: optional(z.string().optional()),
		DEMO_EMAIL: optional(z.email().optional()),
	})
	.superRefine((env, context) => {
		if (env.ENV_MODE !== "prod") return;
		for (const name of ["BASE_URL", "CLOUD_NAME", "CLOUD_KEY", "CLOUD_SECRET", "EMAIL", "PASS_EMAIL"] as const) {
			if (!env[name]) context.addIssue({ code: "custom", path: [name], message: "required when ENV_MODE=prod" });
		}
		if (env.SECRET_KEY.length < 32) {
			context.addIssue({ code: "custom", path: ["SECRET_KEY"], message: "must have at least 32 characters when ENV_MODE=prod" });
		}
	});

const result = schema.safeParse(process.env);
if (!result.success) {
	const problems = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`);
	throw new Error(`Invalid environment variables:\n${problems.join("\n")}`);
}

const withoutTrailingSlash = (url: string) => url.trim().replace(/\/+$/, "");

export default {
	...result.data,
	BASE_URL: withoutTrailingSlash(result.data.BASE_URL || `http://localhost:${result.data.PORT}`),
	CORS_ORIGIN: result.data.CORS_ORIGIN.split(",").map(withoutTrailingSlash),
};

import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["test/**/*.test.mjs"],
		// Separate processes: each file gets its own database, rate limits and working directory.
		pool: "forks",
		testTimeout: 15000,
		hookTimeout: 30000,
	},
});

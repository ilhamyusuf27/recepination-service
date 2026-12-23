import js from "@eslint/js";
import globals from "globals";

export default [
	js.configs.recommended,
	{
		files: ["**/*.js"],
		languageOptions: { sourceType: "commonjs", globals: globals.node },
		// Controllers still swallow errors. Remove this once there is a central error handler.
		rules: { "no-unused-vars": ["error", { caughtErrors: "none" }] },
	},
	{ files: ["**/*.mjs"], languageOptions: { globals: globals.node } },
];

const { z } = require("zod");

const MAX_INTEGER = 2147483647; // Largest value of a Postgres integer column.

const id = (name) => z.coerce.number(`${name} must be a number`).int(`${name} must be a number`).positive(`${name} must be a number`).max(MAX_INTEGER, `${name} must be a number`);

const text = (name, max) => z.string(`${name} is required`).trim().min(1, `${name} is required`).max(max, `${name} must be at most ${max} characters`);

/** For partial updates: a missing or blank value means "keep the current one". */
const keepIfBlank = (schema) => z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional());

const idParam = (name) => z.object({ id: id(name) });

const pagination = z.object({
	page: z.coerce.number("Page must be a number").int().min(1).max(1000000).default(1),
	limit: z.coerce.number("Limit must be a number").int().min(1).max(100).default(5),
});

module.exports = { id, text, keepIfBlank, idParam, pagination };

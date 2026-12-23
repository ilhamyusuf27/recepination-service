import { z } from "zod";

/** Returns the checked data, or throws an error that becomes a 400 response. */
export const parse = <T extends z.ZodType>(schema: T, data: unknown): z.infer<T> => schema.parse(data ?? {});

const MAX_INTEGER = 2147483647; // Largest value of a Postgres integer column.

export const id = (name: string) => z.coerce.number(`${name} must be a number`).int(`${name} must be a number`).positive(`${name} must be a number`).max(MAX_INTEGER, `${name} must be a number`);

export const text = (name: string, max: number) => z.string(`${name} is required`).trim().min(1, `${name} is required`).max(max, `${name} must be at most ${max} characters`);

/** For partial updates: a missing or blank value means "keep the current one". */
export const keepIfBlank = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional());

export const idParam = (name: string) => z.object({ id: id(name) });

/** For lists that are complete unless a limit is given. */
export const optionalPagination = z.object({
	page: z.coerce.number("Page must be a number").int().min(1).max(1000000).default(1),
	limit: z.coerce.number("Limit must be a number").int().min(1).max(100).optional(),
});

export const pagination = z.object({
	page: z.coerce.number("Page must be a number").int().min(1).max(1000000).default(1),
	limit: z.coerce.number("Limit must be a number").int().min(1).max(100).default(5),
});

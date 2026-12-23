/** Postgres error codes, see https://www.postgresql.org/docs/current/errcodes-appendix.html */
export const UNIQUE_VIOLATION = "23505";
export const FOREIGN_KEY_VIOLATION = "23503";

export const hasCode = (error: unknown, code: string) => error instanceof Error && "code" in error && error.code === code;

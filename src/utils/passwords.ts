import bcrypt from "bcrypt";

const BCRYPT_COST = 12;
// Compared against when the user is unknown, so both cases take the same time.
const DUMMY_HASH = "$2b$12$WOvmitDiW3UXXzZpCDwb/.nPmjLZtXNspcd7UbSedinNPS3hmGqFu";

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_COST);
export const checkPassword = (password: string, hash: string | undefined) => bcrypt.compare(password, hash || DUMMY_HASH);
/** Older accounts were hashed at another cost. */
export const needsRehash = (hash: string) => bcrypt.getRounds(hash) !== BCRYPT_COST;

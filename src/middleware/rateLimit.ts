import { ipKeyGenerator, rateLimit, type Options } from "express-rate-limit";

const message = { message: "Too many attempts, please try again later" };
const common: Partial<Options> = { standardHeaders: "draft-7", legacyHeaders: false, message };
const FIFTEEN_MINUTES = 15 * 60 * 1000;

// The frontend proxies logins through its own server, so many users can share one IP.
// The strict limit is therefore per IP and email, with a looser limit per IP.
const loginByEmail = rateLimit({
	...common,
	windowMs: FIFTEEN_MINUTES,
	limit: 10,
	skipSuccessfulRequests: true,
	keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")}:${String((req.body as { email?: unknown } | undefined)?.email).trim().toLowerCase()}`,
});

const loginByIp = rateLimit({ ...common, windowMs: FIFTEEN_MINUTES, limit: 100, skipSuccessfulRequests: true });

export const registrationLimit = rateLimit({ ...common, windowMs: 60 * 60 * 1000, limit: 50 });

export const loginLimit = [loginByIp, loginByEmail];

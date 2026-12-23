import type { Request } from "express";
import { ipKeyGenerator, rateLimit, type Options } from "express-rate-limit";
import { getUser } from "./authenticate.ts";

const message = { message: "Too many attempts, please try again later" };
const common: Partial<Options> = { standardHeaders: "draft-7", legacyHeaders: false, message };
const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

const byIpAndEmail = (req: Request) => `${ipKeyGenerator(req.ip ?? "")}:${String((req.body as { email?: unknown } | undefined)?.email).trim().toLowerCase()}`;
const byUser = (req: Request) => String(getUser(req).user_id);

// The frontend proxies logins through its own server, so many users can share one IP.
// The strict limit is therefore per IP and email, with a looser limit per IP.
const loginByEmail = rateLimit({
	...common,
	windowMs: FIFTEEN_MINUTES,
	limit: 10,
	skipSuccessfulRequests: true,
	keyGenerator: byIpAndEmail,
});

const loginByIp = rateLimit({ ...common, windowMs: FIFTEEN_MINUTES, limit: 100, skipSuccessfulRequests: true });

export const registrationLimit = rateLimit({ ...common, windowMs: ONE_HOUR, limit: 50 });

// Keeps strangers from filling someone's inbox.
export const emailLimit = [rateLimit({ ...common, windowMs: ONE_HOUR, limit: 50 }), rateLimit({ ...common, windowMs: ONE_HOUR, limit: 5, keyGenerator: byIpAndEmail })];

/** Behind authenticationToken. Counts wrong passwords, which answer 403. */
export const passwordLimit = rateLimit({
	...common,
	windowMs: FIFTEEN_MINUTES,
	limit: 10,
	keyGenerator: byUser,
	skipSuccessfulRequests: true,
	requestWasSuccessful: (req, res) => res.statusCode !== 403,
});

/** Behind authenticationToken. Counts only the updates that sent an email. */
export const emailChangeLimit = rateLimit({
	...common,
	windowMs: ONE_HOUR,
	limit: 5,
	keyGenerator: byUser,
	skipSuccessfulRequests: true,
	requestWasSuccessful: (req, res) => !res.locals.emailSent,
});

export const loginLimit = [loginByIp, loginByEmail];

import env from "../config/env.ts";
import HttpError from "./HttpError.ts";

/** Whether this is the shared demo account, which anyone can log in to. */
export const isDemo = ({ email }: { email: string }) => email === env.DEMO_EMAIL;

/** For changes that would lock everyone else out of the demo account. */
export const assertNotDemo = (user: { email: string }, message: string) => {
	if (isDemo(user)) {
		throw new HttpError(403, message);
	}
};

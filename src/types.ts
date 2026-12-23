/** The signed-in user, as stored in the access token. */
export interface AuthUser {
	user_id: number;
	name: string;
	email_user: string;
}

/** What anyone may see about a user. */
export interface PublicUser {
	user_id: number;
	name: string;
	photo_profil: string | null;
}

/** What users may see about themselves. */
export interface OwnUser extends PublicUser {
	phone_number: string;
	email: string;
	isverified: boolean;
	role: string;
}

/** A full row, for internal use only. */
export interface UserRow extends OwnUser {
	password: string;
	email_token: string | null;
}

export interface Recipe {
	recipe_id: number;
	user_id: number | null;
	title: string;
	ingredients: string;
	/** How to cook it. Null for recipes that never got any. */
	steps: string | null;
	/** One of CATEGORIES. */
	category: string | null;
	recipe_images: string | null;
	video_link: string[] | null;
	/** Ids of the users who saved or liked the recipe. */
	save: string[];
	likes: string[];
}

export interface RecipeWithAuthor extends Recipe {
	author: string | null;
}

export interface Comment {
	comment_id: number;
	recipe_id: number | null;
	user_id: number | null;
	comment: string;
	created_at: Date;
	updated_at: Date;
}

export interface CommentWithAuthor extends Comment {
	author: string | null;
	avatar: string | null;
}

declare global {
	// eslint-disable-next-line @typescript-eslint/no-namespace -- the way Express types are extended
	namespace Express {
		interface Request {
			/** Set by authenticationToken. Read it with getUser(req). */
			user?: AuthUser;
		}
	}
}

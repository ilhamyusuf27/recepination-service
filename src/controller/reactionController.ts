import type { RequestHandler } from "express";
import { getUser } from "../middleware/authenticate.ts";
import * as model from "../model/recipeModel.ts";
import type { RecipeWithAuthor } from "../types.ts";
import HttpError from "../utils/HttpError.ts";
import { idParam, optionalPagination, parse } from "../validators/common.ts";
import { byRecipeId } from "../validators/recipes.ts";

interface Messages {
	success: string;
	unchanged: [status: number, message: string];
}

type GetResult = (recipe: RecipeWithAuthor) => Promise<(RecipeWithAuthor | undefined)[]>;

// The list routes answer with every recipe, the "-detail" routes with only the changed one.
const allRecipes: GetResult = () => model.getAll();
const oneRecipe: GetResult = async ({ recipe_id }) => [await model.getById(recipe_id)];

/** Handler that adds or removes the caller's like or save, then answers with getResult. */
const change =
	(apply: (user_id: number, recipe_id: number) => Promise<boolean>, getResult: GetResult, { success, unchanged }: Messages): RequestHandler =>
	async (req, res) => {
		const { recipe_id } = parse(byRecipeId, req.body);
		const recipe = await model.getById(recipe_id);
		if (!recipe) {
			throw new HttpError(404, "Recipe not found");
		}
		if (!(await apply(getUser(req).user_id, recipe_id))) {
			throw new HttpError(...unchanged);
		}
		res.json({ message: success, result: await getResult(recipe) });
	};

const list =
	(getRecipes: typeof model.getLikedBy, notFound: string): RequestHandler =>
	async (req, res) => {
		const { total_data, result } = await getRecipes(parse(idParam("User id"), req.params).id, parse(optionalPagination, req.query));
		if (!result.length) {
			throw new HttpError(404, notFound);
		}
		res.json({ total_data, result });
	};

const LIKE: Messages = { success: "Recipe liked", unchanged: [400, "You already liked this recipe"] };
const UNLIKE: Messages = { success: "Recipe unliked", unchanged: [404, "You have not liked this recipe"] };
const SAVE: Messages = { success: "Recipe saved", unchanged: [400, "You already saved this recipe"] };
const UNSAVE: Messages = { success: "Recipe removed from saved recipes", unchanged: [400, "You have not saved this recipe"] };

export const likeRecipe = change(model.addLike, allRecipes, LIKE);
export const unLikeRecipe = change(model.removeLike, allRecipes, UNLIKE);
export const likeRecipeDetail = change(model.addLike, oneRecipe, LIKE);
export const unLikeRecipeDetail = change(model.removeLike, oneRecipe, UNLIKE);
export const getLikedRecipes = list(model.getLikedBy, "No liked recipes found");

export const saveRecipe = change(model.addSave, allRecipes, SAVE);
export const unSaveRecipe = change(model.removeSave, allRecipes, UNSAVE);
export const saveRecipeDetail = change(model.addSave, oneRecipe, SAVE);
export const unSaveRecipeDetail = change(model.removeSave, oneRecipe, UNSAVE);
export const getSavedRecipes = list(model.getSavedBy, "No saved recipes found");

const model = require("../model/recipeModel");
const HttpError = require("../utils/HttpError");

// The list routes answer with every recipe, the "-detail" routes with only the changed one.
const allRecipes = () => model.getAll();
const oneRecipe = async (recipe_id) => [await model.getById(recipe_id)];

/** Handler that adds or removes the caller's like or save, then answers with getResult. */
const change = (apply, getResult, { success, unchanged }) => async (req, res) => {
	const { recipe_id } = req.valid.body;
	if (!(await model.getById(recipe_id))) {
		throw new HttpError(404, "Recipe not found");
	}
	if (!(await apply(req.user.user_id, recipe_id))) {
		throw new HttpError(...unchanged);
	}
	res.json({ message: success, result: await getResult(recipe_id) });
};

const list = (getRecipes, notFound) => async (req, res) => {
	const result = await getRecipes(req.valid.params.id);
	if (!result.length) {
		throw new HttpError(404, notFound);
	}
	res.json({ total_data: result.length, result });
};

const LIKE = { success: "Recipe liked", unchanged: [400, "You already liked this recipe"] };
const UNLIKE = { success: "Recipe unliked", unchanged: [404, "You have not liked this recipe"] };
const SAVE = { success: "Recipe saved", unchanged: [400, "You already saved this recipe"] };
const UNSAVE = { success: "Recipe removed from saved recipes", unchanged: [400, "You have not saved this recipe"] };

module.exports = {
	likeRecipe: change(model.addLike, allRecipes, LIKE),
	unLikeRecipe: change(model.removeLike, allRecipes, UNLIKE),
	likeRecipeDetail: change(model.addLike, oneRecipe, LIKE),
	unLikeRecipeDetail: change(model.removeLike, oneRecipe, UNLIKE),
	getLikedRecipes: list(model.getLikedBy, "No liked recipes found"),

	saveRecipe: change(model.addSave, allRecipes, SAVE),
	unSaveRecipe: change(model.removeSave, allRecipes, UNSAVE),
	saveRecipeDetail: change(model.addSave, oneRecipe, SAVE),
	unSaveRecipeDetail: change(model.removeSave, oneRecipe, UNSAVE),
	getSavedRecipes: list(model.getSavedBy, "No saved recipes found"),
};

const model = require("../model/recipeModel");
const HttpError = require("../utils/HttpError");

// The list routes answer with every recipe, the "-detail" routes with only the changed one.
const allRecipes = () => model.getAll();
const oneRecipe = async (recipe_id) => [await model.getById(recipe_id)];

/** Handler that adds or removes the caller's like or save, then answers with getResult. */
const change = (apply, getResult, { success, unchanged }) => async (req, res) => {
	const { recipe_id } = req.valid.body;
	if (!(await model.getById(recipe_id))) {
		throw new HttpError(404, "Recipes not found");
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

const LIKE = { success: "Data berhasil di sukai", unchanged: [400, "Data sudah disukai"] };
const UNLIKE = { success: "Recipe sudah tidak disukai", unchanged: [404, "Data like tidak ditemukan"] };
const SAVE = { success: "Data berhasil di simpan", unchanged: [400, "Data sudah tersimpan"] };
const UNSAVE = { success: "Recipe sudah tidak tersimpan", unchanged: [400, "Data tidak ditemukan"] };

module.exports = {
	likeRecipe: change(model.addLike, allRecipes, LIKE),
	unLikeRecipe: change(model.removeLike, allRecipes, UNLIKE),
	likeRecipeDetail: change(model.addLike, oneRecipe, LIKE),
	unLikeRecipeDetail: change(model.removeLike, oneRecipe, UNLIKE),
	getLikedRecipes: list(model.getLikedBy, "Data likes not found!!!!"),

	saveRecipe: change(model.addSave, allRecipes, SAVE),
	unSaveRecipe: change(model.removeSave, allRecipes, UNSAVE),
	saveRecipeDetail: change(model.addSave, oneRecipe, SAVE),
	unSaveRecipeDetail: change(model.removeSave, oneRecipe, UNSAVE),
	getSavedRecipes: list(model.getSavedBy, "Data saves not found!!!!"),
};

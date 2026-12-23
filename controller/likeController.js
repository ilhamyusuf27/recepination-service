const model = require("../model/recipeModel");

// The list routes answer with every recipe, the "-detail" routes with only the changed one.
const allRecipes = () => model.getAllData();
const oneRecipe = (recipe_id) => model.getDataPerPageWithoutPage(recipe_id);

const like = (getResult) => async (req, res) => {
	try {
		const { recipe_id } = req.body;
		const recipe = await oneRecipe(recipe_id);
		if (!recipe.rowCount) {
			return res.status(404).json({ message: "Recipes not found" });
		}
		const updated = await model.addLike(req.user.user_id, recipe_id);
		if (!updated.rowCount) {
			return res.status(400).json({ message: "Data sudah disukai" });
		}
		const getData = await getResult(recipe_id);
		res.status(200).json({ message: "Data berhasil di sukai", result: getData.rows });
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

const unLike = (getResult) => async (req, res) => {
	try {
		const { recipe_id } = req.body;
		const recipe = await oneRecipe(recipe_id);
		if (!recipe.rowCount) {
			return res.status(404).json({ message: "Recipes not found" });
		}
		const updated = await model.removeLike(req.user.user_id, recipe_id);
		if (!updated.rowCount) {
			return res.status(404).json({ message: "Data like tidak ditemukan" });
		}
		const getData = await getResult(recipe_id);
		res.status(200).json({ message: "Recipe sudah tidak disukai", result: getData.rows });
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

const getDataLiked = async (req, res) => {
	try {
		const { id } = req.params;
		const getData = await model.getDataByLiked(id.toString());
		if (getData.rowCount > 0) {
			res.send({ total_data: getData.rowCount, result: getData.rows });
		} else {
			res.status(404).send({ message: "Data likes not found!!!!" });
		}
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

module.exports = {
	likedRecipe: like(allRecipes),
	unLikedRecipe: unLike(allRecipes),
	getDataLiked,
	likedRecipeDetail: like(oneRecipe),
	unLikedRecipeDetail: unLike(oneRecipe),
};

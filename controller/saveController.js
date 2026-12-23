const model = require("../model/recipeModel");

// The list routes answer with every recipe, the "-detail" routes with only the changed one.
const allRecipes = () => model.getAllData();
const oneRecipe = (recipe_id) => model.getDataPerPageWithoutPage(recipe_id);

const save = (getResult) => async (req, res) => {
	try {
		const { recipe_id } = req.body;
		const recipe = await oneRecipe(recipe_id);
		if (!recipe.rowCount) {
			return res.status(404).json({ message: "Data recipe not found" });
		}
		const updated = await model.addSave(req.user.user_id, recipe_id);
		if (!updated.rowCount) {
			return res.status(400).json({ message: "Data sudah tersimpan" });
		}
		const getData = await getResult(recipe_id);
		res.status(200).json({ message: "Data berhasil di simpan", result: getData.rows });
	} catch (error) {
		res.status(400).json({ message: "Program Error!!!" });
	}
};

const unSave = (getResult) => async (req, res) => {
	try {
		const { recipe_id } = req.body;
		const recipe = await oneRecipe(recipe_id);
		if (!recipe.rowCount) {
			return res.status(404).json({ message: "Data recipe not found" });
		}
		const updated = await model.removeSave(req.user.user_id, recipe_id);
		if (!updated.rowCount) {
			return res.status(400).json({ message: "Data tidak ditemukan" });
		}
		const getData = await getResult(recipe_id);
		res.status(200).json({ message: "Recipe sudah tidak tersimpan", result: getData.rows });
	} catch (error) {
		res.status(400).json({ message: "Program Error!!!" });
	}
};

const getDataSave = async (req, res) => {
	try {
		const { id } = req.params;
		const getData = await model.getDataBySave(id.toString());
		if (getData.rowCount > 0) {
			res.status(200).json({ total_data: getData.rowCount, result: getData.rows });
		} else {
			res.status(404).json({ message: "Data saves not found!!!!" });
		}
	} catch (error) {
		res.status(400).json({ message: "Program Error!!!" });
	}
};

module.exports = {
	saveRecipe: save(allRecipes),
	unSaveRecipe: unSave(allRecipes),
	getDataSave,
	saveRecipeDetail: save(oneRecipe),
	unSaveRecipeDetail: unSave(oneRecipe),
};

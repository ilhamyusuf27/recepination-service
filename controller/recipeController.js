const { assertCanModify } = require("../middleware/authenticate");
const model = require("../model/recipeModel");
const HttpError = require("../utils/HttpError");
const uploadImage = require("../utils/uploadImage");

/** The API answers 404 when a list is empty. */
const assertNotEmpty = (rows, message) => {
	if (!rows.length) {
		throw new HttpError(404, message);
	}
};

const findRecipe = async (recipe_id) => {
	const recipe = await model.getById(recipe_id);
	if (!recipe) {
		throw new HttpError(404, `Recipe with id-${recipe_id} not found`);
	}
	return recipe;
};

const getAllDataRecipe = async (req, res) => {
	const { page, limit } = req.valid.query;
	const [total_data, result] = await Promise.all([model.countAll(), model.getPage({ page, limit })]);
	assertNotEmpty(result, "Data recipes not found!!!!");
	res.json({ total_data, result, page, limit });
};

const getAllDataWithoutPagination = async (req, res) => {
	const result = await model.getAll();
	assertNotEmpty(result, "Data not found!!!!");
	res.json({ total_data: result.length, result });
};

const getDataPopular = async (req, res) => {
	const result = await model.getPopular();
	assertNotEmpty(result, "Recipe popular not found!!!!");
	res.json({ total_data: result.length, result });
};

const recipeTrending = async (req, res) => {
	const result = await model.getTrending();
	assertNotEmpty(result, "Trending recipes not found");
	// "totel_data" is a typo, kept because clients may rely on it.
	res.json({ totel_data: result.length, result });
};

const getDataWithComment = async (req, res) => {
	const result = await model.getWithComments();
	assertNotEmpty(result, "Data recipe with comment not found!!!!");
	res.json({ result });
};

const getRecipeByUserId = async (req, res) => {
	const { user_id } = req.valid.body;
	const result = await model.getByUserId(user_id);
	assertNotEmpty(result, `User with id-${user_id} doesn't have recipes!!!`);
	res.json({ result });
};

const getRecipeById = async (req, res) => {
	res.json({ result: [await findRecipe(req.valid.body.recipe_id)] });
};

const getRecipeByIdParams = async (req, res) => {
	res.json({ result: [await findRecipe(req.valid.params.id)] });
};

const getDataByTitle = async (req, res) => {
	const { title } = req.valid.params;
	const result = await model.searchByTitle(title);
	assertNotEmpty(result, `Resep dengan judul ${title} tidak ditemukan`);
	res.json(result);
};

const insertNewRecipe = async (req, res) => {
	const { title, ingredients, video_link } = req.valid.body;
	const recipe_images = req.file ? await uploadImage(req.file) : null;
	const result = await model.insert({ user_id: req.user.user_id, title, ingredients, recipe_images, video_link });
	res.json({ message: "Recipe berhasil ditambah", result });
};

const updateRecipe = async (req, res) => {
	const { recipe_id, title, ingredients, video_link } = req.valid.body;
	const current = await findRecipe(recipe_id);
	await assertCanModify(req.user, current, "You are prohibited from editing this recipe.");

	await model.update({
		recipe_id,
		title: title ?? current.title,
		ingredients: ingredients ?? current.ingredients,
		recipe_images: req.file ? await uploadImage(req.file) : current.recipe_images,
		video_link: video_link ?? current.video_link,
	});
	res.json({ message: "Data berhasil diubah" });
};

const deleteDataRecipe = async (req, res) => {
	const recipe = await findRecipe(req.valid.params.id);
	await assertCanModify(req.user, recipe, "You are prohibited from deleting this recipe.");
	await model.remove(recipe.recipe_id);
	res.json({ message: `Recipe: ${recipe.title} berhasil dihapus` });
};

module.exports = {
	getAllDataRecipe,
	insertNewRecipe,
	recipeTrending,
	getDataByTitle,
	getDataWithComment,
	updateRecipe,
	deleteDataRecipe,
	getRecipeByUserId,
	getRecipeById,
	getAllDataWithoutPagination,
	getRecipeByIdParams,
	getDataPopular,
};

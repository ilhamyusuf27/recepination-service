import type { RequestHandler } from "express";
import { assertCanModify, getUser } from "../middleware/authenticate.ts";
import * as model from "../model/recipeModel.ts";
import HttpError from "../utils/HttpError.ts";
import uploadImage from "../utils/uploadImage.ts";
import { idParam, optionalPagination, pagination, parse } from "../validators/common.ts";
import * as schemas from "../validators/recipes.ts";

/** The API answers 404 when a list is empty. */
const assertNotEmpty = (rows: unknown[], message: string) => {
	if (!rows.length) {
		throw new HttpError(404, message);
	}
};

const findRecipe = async (recipe_id: number) => {
	const recipe = await model.getById(recipe_id);
	if (!recipe) {
		throw new HttpError(404, "Recipe not found");
	}
	return recipe;
};

export const getAllDataRecipe: RequestHandler = async (req, res) => {
	const { page, limit } = parse(pagination, req.query);
	const [total_data, result] = await Promise.all([model.countAll(), model.getPage({ page, limit })]);
	assertNotEmpty(result, "No recipes found");
	res.json({ total_data, result, page, limit });
};

export const getAllDataWithoutPagination: RequestHandler = async (req, res) => {
	const result = await model.getAll();
	assertNotEmpty(result, "No recipes found");
	res.json({ total_data: result.length, result });
};

export const getDataPopular: RequestHandler = async (req, res) => {
	const [total_data, result] = await Promise.all([model.countAll(), model.getPopular(parse(optionalPagination, req.query))]);
	assertNotEmpty(result, "No recipes found");
	res.json({ total_data, result });
};

export const recipeTrending: RequestHandler = async (req, res) => {
	const [total_data, result] = await Promise.all([model.countAll(), model.getTrending(parse(optionalPagination, req.query))]);
	assertNotEmpty(result, "No recipes found");
	// "totel_data" is a typo, kept because clients may rely on it.
	res.json({ totel_data: total_data, result });
};

export const getDataWithComment: RequestHandler = async (req, res) => {
	const result = await model.getWithComments();
	assertNotEmpty(result, "No recipes with comments found");
	res.json({ result });
};

export const getRecipeByUserId: RequestHandler = async (req, res) => {
	const { user_id } = parse(schemas.byUserId, req.body);
	const { total_data, result } = await model.getByUserId(user_id, parse(optionalPagination, req.query));
	assertNotEmpty(result, "This user has no recipes");
	res.json({ total_data, result });
};

export const getRecipeById: RequestHandler = async (req, res) => {
	res.json({ result: [await findRecipe(parse(schemas.byRecipeId, req.body).recipe_id)] });
};

export const getRecipeByIdParams: RequestHandler = async (req, res) => {
	res.json({ result: [await findRecipe(parse(idParam("Recipe id"), req.params).id)] });
};

export const getDataByTitle: RequestHandler = async (req, res) => {
	const { title } = parse(schemas.byTitle, req.params);
	const result = await model.searchByTitle(title);
	assertNotEmpty(result, `No recipes found for "${title}"`);
	res.json(result);
};

// Unlike the older lists, this one answers with an empty list when nothing matches.
export const searchRecipes: RequestHandler = async (req, res) => {
	const { page, limit, ...filters } = parse(schemas.search, req.query);
	res.json({ ...(await model.search(filters, { page, limit })), page, limit });
};

export const getCategories: RequestHandler = (req, res) => {
	res.json({ result: schemas.CATEGORIES });
};

export const insertNewRecipe: RequestHandler = async (req, res) => {
	const { title, ingredients, steps, category, video_link } = parse(schemas.create, req.body);
	const recipe_images = req.file ? await uploadImage(req.file) : null;
	const result = await model.insert({ user_id: getUser(req).user_id, title, ingredients, steps: steps ?? null, category: category ?? null, recipe_images, video_link: video_link ?? null });
	res.json({ message: "Recipe added successfully", result });
};

export const updateRecipe: RequestHandler = async (req, res) => {
	const { recipe_id, title, ingredients, steps, category, video_link } = parse(schemas.update, req.body);
	const current = await findRecipe(recipe_id);
	await assertCanModify(getUser(req), current, "You are not allowed to edit this recipe");

	await model.update({
		recipe_id,
		title: title ?? current.title,
		ingredients: ingredients ?? current.ingredients,
		steps: steps === undefined ? current.steps : steps,
		category: category === undefined ? current.category : category,
		recipe_images: req.file ? await uploadImage(req.file) : current.recipe_images,
		video_link: video_link ?? current.video_link,
	});
	res.json({ message: "Recipe updated successfully" });
};

export const deleteDataRecipe: RequestHandler = async (req, res) => {
	const recipe = await findRecipe(parse(idParam("Recipe id"), req.params).id);
	await assertCanModify(getUser(req), recipe, "You are not allowed to delete this recipe");
	await model.remove(recipe.recipe_id);
	res.json({ message: "Recipe deleted successfully" });
};

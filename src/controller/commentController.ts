import type { RequestHandler } from "express";
import { assertCanModify, getUser } from "../middleware/authenticate.ts";
import * as model from "../model/commentModel.ts";
import HttpError from "../utils/HttpError.ts";
import * as schemas from "../validators/comments.ts";
import { idParam, parse } from "../validators/common.ts";

const findComment = async (comment_id: number) => {
	const comment = await model.getById(comment_id);
	if (!comment) {
		throw new HttpError(404, "Comment not found");
	}
	return comment;
};

export const showAllComment: RequestHandler = async (req, res) => {
	const data = await model.getAll();
	if (!data.length) {
		throw new HttpError(404, "No comments found");
	}
	res.json({ data });
};

export const getDataByRecipeId: RequestHandler = async (req, res) => {
	const result = await model.getByRecipeId(parse(idParam("Recipe id"), req.params).id);
	if (!result.length) {
		throw new HttpError(404, "No comments found");
	}
	res.json({ totalData: result.length, result });
};

export const insertComment: RequestHandler = async (req, res) => {
	const recipe_id = parse(idParam("Recipe id"), req.params).id;
	await model.insert({ recipe_id, user_id: getUser(req).user_id, comment: parse(schemas.create, req.body).comment });
	res.json({ message: "Comment added successfully", result: await model.getByRecipeId(recipe_id) });
};

export const updateComment: RequestHandler = async (req, res) => {
	const { comment_id, comment } = parse(schemas.update, req.body);
	await assertCanModify(getUser(req), await findComment(comment_id), "You are not allowed to edit this comment");
	await model.update(comment_id, comment);
	res.json({ message: "Comment updated successfully" });
};

export const deleteComment: RequestHandler = async (req, res) => {
	const { comment_id } = parse(schemas.remove, req.body);
	await assertCanModify(getUser(req), await findComment(comment_id), "You are not allowed to delete this comment");
	await model.remove(comment_id);
	res.json({ message: `Comment deleted successfully` });
};

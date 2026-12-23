const { assertCanModify } = require("../middleware/authenticate");
const model = require("../model/commentModel");
const HttpError = require("../utils/HttpError");

const findComment = async (comment_id) => {
	const comment = await model.getById(comment_id);
	if (!comment) {
		throw new HttpError(404, "Comment not found");
	}
	return comment;
};

const showAllComment = async (req, res) => {
	const data = await model.getAll();
	if (!data.length) {
		throw new HttpError(404, "Data not found");
	}
	res.json({ data });
};

const getDataByRecipeId = async (req, res) => {
	const result = await model.getByRecipeId(req.valid.params.id);
	if (!result.length) {
		throw new HttpError(404, "Comment not found");
	}
	res.json({ totalData: result.length, result });
};

const insertComment = async (req, res) => {
	const recipe_id = req.valid.params.id;
	await model.insert({ recipe_id, user_id: req.user.user_id, comment: req.valid.body.comment });
	res.json({ message: "Comment added successfully", result: await model.getByRecipeId(recipe_id) });
};

const updateComment = async (req, res) => {
	const { comment_id, comment } = req.valid.body;
	await assertCanModify(req.user, await findComment(comment_id), "You are prohibited from editing this comment.");
	await model.update(comment_id, comment);
	res.json({ message: "Comment has been change successfully" });
};

const deleteComment = async (req, res) => {
	const { comment_id } = req.valid.body;
	await assertCanModify(req.user, await findComment(comment_id), "You are prohibited from deleting this comment.");
	await model.remove(comment_id);
	res.json({ message: `Comment deleted successfully` });
};

module.exports = { showAllComment, insertComment, updateComment, deleteComment, getDataByRecipeId };

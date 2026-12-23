const model = require("../model/commentModel");
const userModel = require("../model/usersModel");

const canModify = async (user, comment) => comment.user_id === user.user_id || (await userModel.isAdmin(user.user_id));

const showAllComment = async (req, res) => {
	try {
		const getData = await model.getAllData();
		if (getData.rowCount > 0) {
			res.status(200).json({ data: getData.rows });
		} else {
			res.status(404).json({ message: "Data not found" });
		}
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

const insertComment = async (req, res) => {
	try {
		const { comment } = req.body;
		const { user_id } = req.user;
		const recipe_id = req.params.id;
		const insertData = await model.insertDataComment({ recipe_id, comment, user_id });
		if (insertData) {
			const getData = await model.getCommentByRecipeId(recipe_id);
			res.status(200).json({ message: "Comment added successfully", result: getData.rows });
		} else {
			res.status(400).json({ message: "Comment failed" });
		}
	} catch (error) {
		res.status(400).send("Program error!!!");
	}
};

const updateComment = async (req, res) => {
	try {
		const { comment_id, comment } = req.body;
		const checkData = await model.getCommentById(comment_id);
		if (checkData.rowCount > 0) {
			if (!(await canModify(req.user, checkData.rows[0]))) {
				return res.status(403).json({ message: "You are prohibited from editing this comment." });
			}
			let inputComment = comment || checkData.rows[0]?.comment;
			const updateData = await model.updateComment(inputComment, comment_id);
			if (updateData) {
				res.status(200).json({ message: "Comment has been change successfully" });
			} else {
				res.status(400).json({ message: "Comment failed to change" });
			}
		} else {
			res.status(404).json({ message: "Comment not found" });
		}
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

const deleteComment = async (req, res) => {
	try {
		const { comment_id } = req.body;
		const getData = await model.getCommentById(comment_id);
		if (getData.rowCount > 0) {
			if (!(await canModify(req.user, getData.rows[0]))) {
				return res.status(403).json({ message: "You are prohibited from deleting this comment." });
			}
			await model.deleteComment(comment_id);
			res.status(200).json({ message: `Comment deleted successfully` });
		} else {
			res.status(400).json({ message: "Comment failed to delete" });
		}
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

const getDataByRecipeId = async (req, res) => {
	try {
		const { id } = req.params;
		const getData = await model.getCommentByRecipeId(id);
		if (getData.rowCount > 0) {
			res.status(200).json({
				totalData: getData.rowCount,
				result: getData.rows,
			});
		} else {
			res.status(404).json({ message: "Comment not found" });
		}
	} catch (error) {
		res.status(400).json({ message: "Program error!!!" });
	}
};

module.exports = { showAllComment, insertComment, updateComment, deleteComment, getDataByRecipeId };

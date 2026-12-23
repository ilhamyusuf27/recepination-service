const db = require("../db");

const getAllData = () => {
	return new Promise((resolve, reject) => {
		db.query("SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id ORDER BY recipe_id DESC", (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getDataPopular = () => {
	return new Promise((resolve, reject) => {
		db.query("SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id ORDER BY CARDINALITY(likes) DESC;", (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getDataPerPage = (params) => {
	return new Promise((resolve, reject) => {
		db.query(
			"SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id ORDER BY recipe_id ASC LIMIT $2 OFFSET (($1 -1) * $2)",
			[params.currentPage, params.limit],
			(error, result) => {
				if (error) {
					reject(error);
				} else {
					resolve(result);
				}
			}
		);
	});
};

const getDataPerPageWithoutPage = (id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id WHERE recipe_id = $1", [id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getDataWithComment = () => {
	return new Promise((resolve, reject) => {
		db.query(
			"SELECT recipe.recipe_id, recipe.title, recipe.ingredients, comments.comment_id ,comments.recipe_id, comments.comment FROM recipe INNER JOIN comments ON recipe.recipe_id = comments.recipe_id ORDER BY recipe.recipe_id",
			(error, result) => {
				if (error) {
					reject(error);
				} else {
					resolve(result);
				}
			}
		);
	});
};

const insertDataRecipe = (props) => {
	return new Promise((resolve, reject) => {
		db.query(
			"INSERT INTO recipe (user_id, title, ingredients, recipe_images, video_link ) VALUES ($1, $2, $3, $4, $5) RETURNING *",
			[props.user_id, props.title, props.ingredients, props.recipe_images, props.video_link],
			(error, result) => {
				if (error) {
					reject(error);
				} else {
					resolve(result);
				}
			}
		);
	});
};

const getDataByName = (title) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM recipe WHERE LOWER(title) LIKE $1", [title], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getDataById = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM recipe WHERE recipe_id = $1", [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getRecipeTrending = () => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM recipe ORDER BY recipe_id DESC", (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const updateDataRecipe = (props) => {
	return new Promise((resolve, reject) => {
		db.query(
			"UPDATE recipe SET title = $1, ingredients = $2, recipe_images = $3, video_link = $4 WHERE recipe_id = $5",
			[props.title, props.ingredients, props.recipe_images, props.video_link, props.recipe_id],
			(error, result) => {
				if (error) {
					reject(error);
				} else {
					resolve(result);
				}
			}
		);
	});
};

const deleteRecipe = (recipe_id) => {
	return new Promise((resolve, reject) => {
		db.query("DELETE FROM recipe WHERE recipe_id = $1", [recipe_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getRecipeByUserId = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id WHERE recipe.user_id = $1 ORDER BY recipe_id DESC", [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};
const getRecipeById = (recipe_id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM recipe WHERE recipe_id = $1", [recipe_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

// Changes one user's entry in a single statement, so simultaneous requests cannot overwrite each other.
const addSave = (user_id, recipe_id) => {
	return db.query("UPDATE recipe SET save = array_append(COALESCE(save, '{}'), $1::varchar) WHERE recipe_id = $2 AND NOT ($1::varchar = ANY(COALESCE(save, '{}')))", [String(user_id), recipe_id]);
};

const removeSave = (user_id, recipe_id) => {
	return db.query("UPDATE recipe SET save = array_remove(save, $1::varchar) WHERE recipe_id = $2 AND $1::varchar = ANY(save)", [String(user_id), recipe_id]);
};

const getDataBySave = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id WHERE $1 = ANY(save);", [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

// Changes one user's entry in a single statement, so simultaneous requests cannot overwrite each other.
const addLike = (user_id, recipe_id) => {
	return db.query("UPDATE recipe SET likes = array_append(COALESCE(likes, '{}'), $1::varchar) WHERE recipe_id = $2 AND NOT ($1::varchar = ANY(COALESCE(likes, '{}')))", [String(user_id), recipe_id]);
};

const removeLike = (user_id, recipe_id) => {
	return db.query("UPDATE recipe SET likes = array_remove(likes, $1::varchar) WHERE recipe_id = $2 AND $1::varchar = ANY(likes)", [String(user_id), recipe_id]);
};

const getDataByLiked = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT recipe.*, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id WHERE $1 = ANY(likes) ORDER BY recipe_id DESC;", [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

module.exports = {
	getAllData,
	getDataPerPage,
	insertDataRecipe,
	getRecipeTrending,
	getDataByName,
	getDataWithComment,
	getDataById,
	updateDataRecipe,
	deleteRecipe,
	getRecipeByUserId,
	getRecipeById,
	getDataPerPageWithoutPage,
	addSave,
	removeSave,
	getDataBySave,
	addLike,
	removeLike,
	getDataByLiked,
	getDataPopular,
};

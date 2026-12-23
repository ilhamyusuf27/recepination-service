const db = require("../db");

// Likes and saves live in their own tables, but the API returns them as arrays of user ids.
const userIds = (table) => `ARRAY(SELECT user_id::varchar FROM ${table} WHERE ${table}.recipe_id = recipe.recipe_id ORDER BY created_at, user_id)`;
const RECIPE_COLUMNS = `recipe.*, ${userIds("recipe_saves")} AS save, ${userIds("recipe_likes")} AS likes`;
const SELECT_WITH_AUTHOR = `SELECT ${RECIPE_COLUMNS}, users.name AS author FROM recipe LEFT JOIN users ON recipe.user_id = users.user_id`;

const getAllData = () => {
	return new Promise((resolve, reject) => {
		db.query(`${SELECT_WITH_AUTHOR} ORDER BY recipe_id DESC`, (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const countAll = async () => {
	const { rows } = await db.query("SELECT COUNT(*)::int AS total FROM recipe");
	return rows[0].total;
};

const getDataPopular = () => {
	return new Promise((resolve, reject) => {
		db.query(`${SELECT_WITH_AUTHOR} ORDER BY (SELECT COUNT(*) FROM recipe_likes WHERE recipe_likes.recipe_id = recipe.recipe_id) DESC, recipe_id DESC`, (error, result) => {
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
			`${SELECT_WITH_AUTHOR} ORDER BY recipe_id ASC LIMIT $2 OFFSET (($1 -1) * $2)`,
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
		db.query(`${SELECT_WITH_AUTHOR} WHERE recipe_id = $1`, [id], (error, result) => {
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
			`INSERT INTO recipe (user_id, title, ingredients, recipe_images, video_link ) VALUES ($1, $2, $3, $4, $5) RETURNING ${RECIPE_COLUMNS}`,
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
		db.query(`SELECT ${RECIPE_COLUMNS} FROM recipe WHERE LOWER(title) LIKE $1`, [title], (error, result) => {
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
		db.query(`SELECT ${RECIPE_COLUMNS} FROM recipe WHERE recipe_id = $1`, [user_id], (error, result) => {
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
		db.query(`SELECT ${RECIPE_COLUMNS} FROM recipe ORDER BY recipe_id DESC`, (error, result) => {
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
		db.query(`${SELECT_WITH_AUTHOR} WHERE recipe.user_id = $1 ORDER BY recipe_id DESC`, [user_id], (error, result) => {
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
		db.query(`SELECT ${RECIPE_COLUMNS} FROM recipe WHERE recipe_id = $1`, [recipe_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const addSave = (user_id, recipe_id) => db.query("INSERT INTO recipe_saves (user_id, recipe_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [user_id, recipe_id]);

const removeSave = (user_id, recipe_id) => db.query("DELETE FROM recipe_saves WHERE user_id = $1 AND recipe_id = $2", [user_id, recipe_id]);

const getDataBySave = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query(`${SELECT_WITH_AUTHOR} WHERE recipe_id IN (SELECT recipe_id FROM recipe_saves WHERE user_id = $1) ORDER BY recipe_id DESC`, [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const addLike = (user_id, recipe_id) => db.query("INSERT INTO recipe_likes (user_id, recipe_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [user_id, recipe_id]);

const removeLike = (user_id, recipe_id) => db.query("DELETE FROM recipe_likes WHERE user_id = $1 AND recipe_id = $2", [user_id, recipe_id]);

const getDataByLiked = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query(`${SELECT_WITH_AUTHOR} WHERE recipe_id IN (SELECT recipe_id FROM recipe_likes WHERE user_id = $1) ORDER BY recipe_id DESC`, [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

module.exports = {
	countAll,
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

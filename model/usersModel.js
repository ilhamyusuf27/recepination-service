const db = require("../db");

// Never return password or email_token to clients.
const PUBLIC_COLUMNS = "user_id, name, photo_profil";
const OWN_COLUMNS = "user_id, name, phone_number, email, photo_profil, isverified, role";

const getAllData = () => {
	return new Promise((resolve, reject) => {
		db.query(`SELECT ${PUBLIC_COLUMNS} FROM users`, (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getAllDataPagination = (params) => {
	return new Promise((resolve, reject) => {
		db.query(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY user_id ASC LIMIT $2 OFFSET (($1 -1) * $2)`, [params.currentPage, params.limit], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getPublicDataById = (id) => db.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE user_id = $1`, [id]);

const isAdmin = async (id) => {
	const { rows } = await db.query("SELECT role FROM users WHERE user_id = $1", [id]);
	return rows[0]?.role === "admin";
};

// Full row, for internal use only.
const getDataById = (id) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM users WHERE user_id = $1", [id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const getDataByEmail = (email) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM users WHERE email = $1", [email], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const insertDataUser = (props) => {
	return new Promise((resolve, reject) => {
		db.query(
			`INSERT INTO users (name, phone_number, email, password, email_token) VALUES ($1, $2, $3, $4, $5) RETURNING ${OWN_COLUMNS}`,
			[props.name, props.phone_number, props.email, props.password, props.email_token],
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

const updateDataUser = (props) => {
	return new Promise((resolve, reject) => {
		db.query(
			"UPDATE users SET name = $1, phone_number = $2, email = $3, photo_profil = $4 WHERE user_id = $5",
			[props.name, props.phone_number, props.email, props.photo_profil, props.user_id],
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

const updateImageUser = (props) => {
	return new Promise((resolve, reject) => {
		db.query("UPDATE users SET photo_profil = $1 WHERE user_id = $2", [props.photo_profil, props.user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const deleteDataUser = (user_id) => {
	return new Promise((resolve, reject) => {
		db.query("DELETE FROM users WHERE user_id = $1", [user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

const findToken = (token) => {
	return new Promise((resolve, reject) => {
		db.query("SELECT * FROM users WHERE email_token = $1", [token], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};
const verifiedEmail = (data) => {
	const { token, isverified, user_id } = data;
	return new Promise((resolve, reject) => {
		db.query(`UPDATE users SET email_token=$1, isverified=$2 WHERE user_id = $3 RETURNING ${OWN_COLUMNS}`, [token, isverified, user_id], (error, result) => {
			if (error) {
				reject(error);
			} else {
				resolve(result);
			}
		});
	});
};

module.exports = { getAllData, getDataById, getPublicDataById, isAdmin, getDataByEmail, insertDataUser, updateDataUser, deleteDataUser, getAllDataPagination, updateImageUser, findToken, verifiedEmail };

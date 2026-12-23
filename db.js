const { Pool } = require("pg");
const config = require("./config/database");

const pool = new Pool(config);

// An idle connection can drop at any time. The pool replaces it, so this must not stop the server.
pool.on("error", (error) => console.error("Idle database connection failed:", error.message));

module.exports = pool;

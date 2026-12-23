require("dotenv").config();
const jwt = require("jsonwebtoken");

const getBearerToken = (req) => {
	const [scheme, token] = (req.headers?.authorization || "").split(" ");
	return scheme.toLowerCase() === "bearer" && token ? token : null;
};

const authenticationToken = (req, res, next) => {
	const token = getBearerToken(req);
	if (!token) {
		return res.status(401).json({ message: "Please input token first" });
	}

	try {
		req.user = jwt.verify(token, process.env.SECRET_KEY, { algorithms: ["HS256"] });
	} catch (error) {
		const message = error.name === "TokenExpiredError" ? "Token expired, please login again" : "Token is invalid";
		return res.status(401).json({ message });
	}
	next();
};

module.exports = { authenticationToken, getBearerToken };

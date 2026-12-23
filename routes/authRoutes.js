const Router = require("express").Router();
const controller = require("../controller/authController");
const { loginLimit, registrationLimit } = require("../middleware/rateLimit");
const validate = require("../middleware/validate");
const schemas = require("../validators/users");

Router.post("/login", loginLimit, validate({ body: schemas.login }), controller.login);
Router.post("/registration", registrationLimit, validate({ body: schemas.registration }), controller.insertNewUser);
Router.get("/user/verify-email", validate({ query: schemas.verifyEmail }), controller.verifiedEmail);
Router.get("/refresh-token", controller.refreshToken);
Router.post("/logout", controller.logout);

module.exports = Router;

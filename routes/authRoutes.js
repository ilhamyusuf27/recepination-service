const Router = require("express").Router();
const controller = require("../controller/authController");
const { loginLimit, registrationLimit } = require("../middleware/rateLimit");

Router.post("/login", loginLimit, controller.login);
Router.post("/registration", registrationLimit, controller.insertNewUser);
Router.get("/user/verify-email", controller.verifiedEmail);
Router.get("/refresh-token", controller.refreshToken);
Router.post("/logout", controller.logout);

module.exports = Router;

const Router = require("express").Router();
const controller = require("../controller/usersController");
const { authenticationToken, requireAdmin } = require("../middleware/authenticate");
const { userUpload } = require("../middleware/upload");
const validate = require("../middleware/validate");
const { idParam, pagination } = require("../validators/common");
const schemas = require("../validators/users");

Router.get("/users", validate({ query: pagination }), controller.getDataUsers);
Router.get("/users/:id", validate({ params: idParam("User id") }), controller.getDataById);
Router.patch("/users/update", authenticationToken, userUpload, validate({ body: schemas.update }), controller.updateUser);
Router.patch("/users/upload", authenticationToken, userUpload, controller.updateImageUser);
Router.delete("/users/delete", authenticationToken, requireAdmin, validate({ body: schemas.remove }), controller.deleteUser);

module.exports = Router;

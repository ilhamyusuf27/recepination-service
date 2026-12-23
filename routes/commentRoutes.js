const Router = require("express").Router();
const controller = require("../controller/commentController");
const { authenticationToken } = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { idParam } = require("../validators/common");
const schemas = require("../validators/comments");

const params = idParam("Recipe id");

Router.get("/all-comments", controller.showAllComment);
Router.get("/get-comment/:id", validate({ params }), controller.getDataByRecipeId);
Router.post("/recipe/comments/:id", authenticationToken, validate({ params, body: schemas.create }), controller.insertComment);
Router.patch("/recipe/comment/edit", authenticationToken, validate({ body: schemas.update }), controller.updateComment);
Router.delete("/recipe/comment/delete", authenticationToken, validate({ body: schemas.remove }), controller.deleteComment);

module.exports = Router;

const Router = require("express").Router();
const controller = require("../controller/recipeController");
const { authenticationToken } = require("../middleware/authenticate");
const { recipeUpload } = require("../middleware/upload");
const validate = require("../middleware/validate");
const { idParam, pagination } = require("../validators/common");
const schemas = require("../validators/recipes");

const recipeId = validate({ params: idParam("Recipe id") });

Router.get("/recipes", validate({ query: pagination }), controller.getAllDataRecipe);
Router.get("/recipes/all", controller.getAllDataWithoutPagination);
Router.get("/recipes/popular", controller.getDataPopular);
Router.post("/recipe/id", validate({ body: schemas.byUserId }), controller.getRecipeByUserId);
Router.get("/recipe/id/:id", recipeId, controller.getRecipeByIdParams);
Router.post("/recipe/recipe-id", validate({ body: schemas.byRecipeId }), controller.getRecipeById);
Router.post("/recipes/add", authenticationToken, recipeUpload, validate({ body: schemas.create }), controller.insertNewRecipe);
Router.get("/recipe/trending", controller.recipeTrending);
Router.get("/recipes/find/:title", validate({ params: schemas.search }), controller.getDataByTitle);
Router.get("/recipes/comments", controller.getDataWithComment);
Router.patch("/recipes/edit", authenticationToken, recipeUpload, validate({ body: schemas.update }), controller.updateRecipe);
Router.delete("/delete/recipe/:id", authenticationToken, recipeId, controller.deleteDataRecipe);

module.exports = Router;

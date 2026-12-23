const Router = require("express").Router();
const controller = require("../controller/reactionController");
const { authenticationToken } = require("../middleware/authenticate");
const { recipeUpload } = require("../middleware/upload");
const validate = require("../middleware/validate");
const { idParam } = require("../validators/common");
const { byRecipeId } = require("../validators/recipes");

// recipeUpload is here so that form data keeps working next to JSON.
const change = [authenticationToken, recipeUpload, validate({ body: byRecipeId })];
const userId = validate({ params: idParam("User id") });

Router.patch("/recipes/like", change, controller.likeRecipe);
Router.patch("/recipes/un-like", change, controller.unLikeRecipe);
Router.patch("/recipes/like-detail", change, controller.likeRecipeDetail);
Router.patch("/recipes/un-like-detail", change, controller.unLikeRecipeDetail);
Router.get("/recipes/liked/:id", userId, controller.getLikedRecipes);

Router.patch("/recipes/save", change, controller.saveRecipe);
Router.patch("/recipes/un-save", change, controller.unSaveRecipe);
Router.patch("/recipes/save-detail", change, controller.saveRecipeDetail);
Router.patch("/recipes/un-save-detail", change, controller.unSaveRecipeDetail);
Router.get("/recipes/save/:id", userId, controller.getSavedRecipes);

module.exports = Router;

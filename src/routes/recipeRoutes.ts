import { Router } from "express";
import * as controller from "../controller/recipeController.ts";
import { authenticationToken } from "../middleware/authenticate.ts";
import { recipeUpload } from "../middleware/upload.ts";

const router = Router();

router.get("/recipes", controller.getAllDataRecipe);
router.get("/recipes/search", controller.searchRecipes);
router.get("/categories", controller.getCategories);
router.get("/recipes/all", controller.getAllDataWithoutPagination);
router.get("/recipes/popular", controller.getDataPopular);
router.post("/recipe/id", controller.getRecipeByUserId);
router.get("/recipe/id/:id", controller.getRecipeByIdParams);
router.post("/recipe/recipe-id", controller.getRecipeById);
router.post("/recipes/add", authenticationToken, recipeUpload, controller.insertNewRecipe);
router.get("/recipe/trending", controller.recipeTrending);
router.get("/recipes/find/:title", controller.getDataByTitle);
router.get("/recipes/comments", controller.getDataWithComment);
router.patch("/recipes/edit", authenticationToken, recipeUpload, controller.updateRecipe);
router.delete("/delete/recipe/:id", authenticationToken, controller.deleteDataRecipe);

export default router;

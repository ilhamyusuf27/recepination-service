import { Router } from "express";
import * as controller from "../controller/reactionController.ts";
import { authenticationToken } from "../middleware/authenticate.ts";
import { recipeUpload } from "../middleware/upload.ts";

const router = Router();

// recipeUpload is here so that form data keeps working next to JSON.
const change = [authenticationToken, recipeUpload];

router.patch("/recipes/like", change, controller.likeRecipe);
router.patch("/recipes/un-like", change, controller.unLikeRecipe);
router.patch("/recipes/like-detail", change, controller.likeRecipeDetail);
router.patch("/recipes/un-like-detail", change, controller.unLikeRecipeDetail);
router.get("/recipes/liked/:id", controller.getLikedRecipes);

router.patch("/recipes/save", change, controller.saveRecipe);
router.patch("/recipes/un-save", change, controller.unSaveRecipe);
router.patch("/recipes/save-detail", change, controller.saveRecipeDetail);
router.patch("/recipes/un-save-detail", change, controller.unSaveRecipeDetail);
router.get("/recipes/save/:id", controller.getSavedRecipes);

export default router;

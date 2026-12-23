import { Router } from "express";
import * as controller from "../controller/commentController.ts";
import { authenticationToken } from "../middleware/authenticate.ts";

const router = Router();

router.get("/all-comments", controller.showAllComment);
router.get("/get-comment/:id", controller.getDataByRecipeId);
router.post("/recipe/comments/:id", authenticationToken, controller.insertComment);
router.patch("/recipe/comment/edit", authenticationToken, controller.updateComment);
router.delete("/recipe/comment/delete", authenticationToken, controller.deleteComment);

export default router;

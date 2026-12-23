import { Router } from "express";
import * as controller from "../controller/usersController.ts";
import { authenticationToken, requireAdmin } from "../middleware/authenticate.ts";
import { userUpload } from "../middleware/upload.ts";

const router = Router();

router.get("/users", controller.getDataUsers);
// Before /users/:id, which would match it too.
router.get("/users/me", authenticationToken, controller.getOwnData);
router.get("/users/:id", controller.getDataById);
router.patch("/users/update", authenticationToken, userUpload, controller.updateUser);
router.patch("/users/upload", authenticationToken, userUpload, controller.updateImageUser);
router.delete("/users/delete", authenticationToken, requireAdmin, controller.deleteUser);

export default router;

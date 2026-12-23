import { Router } from "express";
import * as controller from "../controller/authController.ts";
import { emailLimit, loginLimit, registrationLimit } from "../middleware/rateLimit.ts";

const router = Router();

router.post("/login", loginLimit, controller.login);
router.post("/registration", registrationLimit, controller.insertNewUser);
router.get("/user/verify-email", controller.verifiedEmail);
router.post("/resend-verification", emailLimit, controller.resendVerification);
router.post("/forgot-password", emailLimit, controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);
router.get("/refresh-token", controller.refreshToken);
router.post("/logout", controller.logout);

export default router;

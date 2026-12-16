import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import validatorMiddleware from "../middlewares/validate.middleware.js";
import AuthValidator from "../validators/auth.validator.js";
import { verificationLimiter } from "../middlewares/limiter.middleware.js";

const router = Router();

router.post("/auth/login", validatorMiddleware(AuthValidator.login), AuthController.login);
router.post("/auth/register", validatorMiddleware(AuthValidator.register), AuthController.register);
router.get("/auth/verify", AuthController.verify);
router.post("/auth/resend-verification", verificationLimiter, AuthController.resendVerification)
router.get("/auth/recover", AuthController.verifyRecoverToken);
router.post("/auth/recover", validatorMiddleware(AuthValidator.forgot), AuthController.sendRecoverEmail);
router.post("/auth/reset-password", AuthController.resetPassword);
router.get("/auth/me", AuthController.me);
router.post("/auth/refresh-token", AuthController.refreshToken);
router.post("/auth/logout", AuthController.logout);

export default router;
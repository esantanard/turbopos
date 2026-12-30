import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import validatorMiddleware from "../middlewares/validate.middleware.js";
import AuthValidator from "../validators/auth.validator.js";
import { AuthLimiter } from "../middlewares/limiter.middleware.js";
import authMiddleware from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/auth/login",
    AuthLimiter.login,
    validatorMiddleware(AuthValidator.login),
    AuthController.login
);
router.post("/auth/register",
    AuthLimiter.register,
    validatorMiddleware(AuthValidator.register),
    AuthController.register
);
//Cambiarlo a Post
router.get("/auth/verify",
    validatorMiddleware(AuthValidator.verify, "query"),
    AuthController.verify
);
router.post("/auth/resend-verification",
    AuthLimiter.resendVerification,
    validatorMiddleware(AuthValidator.resendVerification),
    AuthController.resendVerification
);
//Cambiarlo a Post
router.get("/auth/recover",
    validatorMiddleware(AuthValidator.verifyRecoverToken, "query"),
    AuthController.verifyRecoverToken
);
router.post("/auth/recover",
    AuthLimiter.passwordRecovery,
    validatorMiddleware(AuthValidator.forgot),
    AuthController.sendRecoverEmail
);
router.post("/auth/reset-password",
    AuthLimiter.passwordReset,
    validatorMiddleware(AuthValidator.reset),
    AuthController.resetPassword
);
router.get("/auth/me",
    authMiddleware,
    AuthController.me
);
router.post("/auth/refresh-token",
    AuthController.refreshToken
);
router.post("/auth/logout",
    AuthController.logout
);

export default router;
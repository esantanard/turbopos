import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";

const router = Router();

router.post("/auth/login", AuthController.login);
router.post("/auth/register", AuthController.register);
router.get("/auth/verify", AuthController.verify);
router.get("/auth/recover", AuthController.verifyRecoverToken);
router.post("/auth/recover", AuthController.sendRecoverEmail);
router.post("/auth/reset-password", AuthController.resetPassword);
router.get("/auth/me", AuthController.me);
router.post("/auth/logout", AuthController.logout);

export default router;
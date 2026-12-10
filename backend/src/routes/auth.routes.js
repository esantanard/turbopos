import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";

const router = Router();

router.post("/auth/login", AuthController.login);
router.post("/auth/register", AuthController.register);
router.get("/auth/verify", AuthController.verify);
//router.post("/auth/recover", AuthController.recover);
router.get("/auth/me", AuthController.me);
router.post("/auth/logout", AuthController.logout);

export default router;
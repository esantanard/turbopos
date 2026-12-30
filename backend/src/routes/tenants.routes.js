import { Router } from "express";
import TenantController from "../controllers/tenants.controller.js";
import AuthMiddleware from "../middlewares/auth.middleware.js";

const router = Router();

//router.get("/tenants", AuthMiddleware, TenantController.getTenants);
router.post('/tenants/:tenantId/members', TenantController.addMember)

export default router;
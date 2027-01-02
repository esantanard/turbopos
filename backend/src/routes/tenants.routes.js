import { Router } from "express";
import TenantController from "../controllers/tenants.controller.js";
import AuthMiddleware from "../middlewares/auth.middleware.js";
import requireTenant from "../middlewares/tenant.middleware.js";
import validatorMiddleware from "../middlewares/validate.middleware.js";
import TenantsValidator from "../validators/tenants.validator.js";

const router = Router();
router.use(AuthMiddleware, requireTenant);

router.get("/tenants", TenantController.getTenants);
router.post(
    "/tenants",
    validatorMiddleware(TenantsValidator.create),
    TenantController.create
);

export default router;
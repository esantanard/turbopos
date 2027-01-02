import { getTenantContext } from "../context/tenant.context.js";
import { withTransaction } from "../db.js";
import TenantService from "../services/tenant.services.js";
import AuthController from "./auth.controller.js";

export default class TenantController {
    static getTenants = async (req, res) => {
        const { id: userId } = req.user;

        const rows = await TenantService.getTenants(userId);

        const tenants = rows.map(({ id, ...resto }) => resto);

        res.status(200).json({
            ok: true,
            tenants
        })
    }

    static create = async (req, res) => {
        const { type, name, legalName, taxId, phone, address, currency, timezone, taxRate } = req.body;
        const { id: userId } = req.user;

        const addedTenant = await TenantService.create({ type, name, legalName, taxId, phone, address, currency, timezone, taxRate, userId });


        res.status(200).json({
            ok: true,
            tenant: addedTenant,
            message: "Empresa creada exitosamente"
        })
    }
}
import { runWithTenantContext } from "../context/tenant.context.js";
import AppError from "../utils/appError.js";

const ALLOWED_TENANTS_STATUSES = new Set(['active', 'trial'])

const requireTenant = (req, res, next) => {
    const tenant = req.tenant

    if (!tenant?.id) {
        return next(new AppError('No hay un negocio activo',
            403,
            { code: 'TENANT_REQUIRED' }));
    }

    if (!ALLOWED_TENANTS_STATUSES.has(tenant.status)) {
        return next(new AppError('El negocio no esta activo, para operar',
            403,
            { code: 'TENANT_INACTIVE' }
        ))
    }

    return runWithTenantContext({
        tenantId: tenant.id,
        tenantPublicId: tenant.publicId,
        userId: req.user?.id ?? null
    },
        () => next()
    );
}

export default requireTenant;
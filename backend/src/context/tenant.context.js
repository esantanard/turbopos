import { AsyncLocalStorage } from 'node:async_hooks';
import AppError from '../utils/appError.js';

const tenantStorage = new AsyncLocalStorage();

export function runWithTenantContext(context, fn) {
    return tenantStorage.run(context, fn);
}

export function getTenantContext() {
    return tenantStorage.getStore() ?? null;
}

// ==========================
// ⚠️ SOLO PARA TESTS UNITARIOS
// ==========================
export const _setTenantContextDirectly = (context) => {
    tenantStorage.enterWith(context);
};

export function getRequiredTenantId() {
    const store = tenantStorage.getStore();

    if (!store?.tenantId) {
        throw new AppError("Tenant es requerido",
            403,
            { code: 'TENANT_CONTEXT_MISSING' });
    }

    return store.tenantId;
}

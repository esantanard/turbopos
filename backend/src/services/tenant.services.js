import crypto from 'node:crypto';
import TenantsModel from "../models/tenants.models.js";
import { companySlug, isDuplicatedKeyErr, normalizePhone, normalizeTaxId } from "../utils/functions.js";
import { withTransaction } from '../db.js';
import AppError from '../utils/appError.js';
import TenantMembershipModel from '../models/tenantMembership.models.js';
import RoleModel from '../models/role.models.js';

const MAX_TENANT_SLUG_LENGTH = 100;
const SLUG_SUFFIX_BYTES = 3; // 6 caracteres hex
const MAX_BASE_SLUG_LENGTH = MAX_TENANT_SLUG_LENGTH - (SLUG_SUFFIX_BYTES * 2 + 1); // 93
const MAX_TENANT_SLUG_ATTEMPTS = 5;


export default class TenantService {
    static async getTenants(userId) {
        const results = await TenantsModel.getTenantFromUser(userId)

        return results ?? null;

    }

    static create = async ({ type, name, legalName, taxId, phone, address, currency, timezone, taxRate, userId }) => {
        const tenantPublicId = crypto.randomUUID();
        const trimmedCompanyName = typeof name === 'string' ? name.trim() : '';
        const trimmedLegalName = typeof legalName === 'string' ? legalName.trim() : '';
        const tenantType = type;
        const tenantLegalName = trimmedLegalName;
        const taxIdNormalized = normalizeTaxId(taxId);
        const slug = companySlug(trimmedCompanyName, MAX_BASE_SLUG_LENGTH);
        const phoneNormalized = normalizePhone(phone)

        const result = await withTransaction(async (conn) => {
            let tenant = null
            for (let attempts = 0; attempts < MAX_TENANT_SLUG_ATTEMPTS; attempts += 1) {

                const candidateSlug = attempts === 0 ? slug : `${slug}-${crypto.randomBytes(SLUG_SUFFIX_BYTES).toString('hex')}`;

                try {
                    tenant = await TenantsModel.create({
                        public_id: tenantPublicId,
                        name: trimmedCompanyName,
                        legal_name: tenantLegalName ? tenantLegalName : null,
                        slug: candidateSlug,
                        tax_id: taxIdNormalized ? taxIdNormalized : null,
                        owner_user_id: userId,
                        type: tenantType,
                        phone: phoneNormalized,
                        address: address ? address : null,
                        currency: currency ? currency : null,
                        timezone: timezone ? timezone : null,
                        taxRate: taxRate ? taxRate : null
                    }, conn);
                    break;
                } catch (err) {
                    if (
                        isDuplicatedKeyErr(err, 'uq_tenants_slug') && attempts < MAX_TENANT_SLUG_ATTEMPTS - 1
                    ) {
                        continue
                    }
                    if (
                        isDuplicatedKeyErr(err, 'uq_tenants_tax_id')
                    ) {
                        throw new AppError("El RNC o Cedula ya existe", 409, { code: "DUPLICATED_TAX_ID" });
                    }

                    throw new AppError("Error al crear la empresa", 500, { code: "CREATED_ERROR" });
                }
            }

            if (!tenant?.id) {
                throw new AppError('No se pudo crear el tenant')
            }

            const membership = await TenantMembershipModel.create({
                tenantId: tenant.id,
                userId: userId,
                invitedBy: null
            }, conn)
            if (!membership?.id) {
                throw new Error('No se pudo crear la membresia del tenant')
            }

            const roleOwner = await RoleModel.findRoleModelBySlug('owner', conn);
            if (!roleOwner) {
                throw new Error('No se encontró el rol en el sistema')
            }

            const roleAssigned = await TenantMembershipModel.assignRole({
                membershipId: membership.id,
                roleId: roleOwner.id
            }, conn)
            if (!roleAssigned) {
                throw new Error('No se pudo asignar el rol a la membresia')
            }

            return {
                id: tenant.insertId,
                publicId: tenant.public_id,
                name: tenant.name,
                slug: tenant.slug,
                type: tenant.type
            }
        })


        /*void EmailService.sendVerificationEmail(email, token).catch((err) => {
            console.log("[auth] Email de registro no pudo ser enviado")
        });
*/
        return result;
    }

}

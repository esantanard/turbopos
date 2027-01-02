import Joi from "joi";
import { normalizeTaxId } from "../utils/functions.js";

export const TENANT_TYPES = ["business", "individual"];
export const SUPPORTED_CURRENCIES = ["DOP", "USD"];
export const SUPPORTED_TIMEZONES = ["America/Santo_Domingo", "America/Mexico_City"];

const type = Joi.string()
    .trim()
    .lowercase()
    .valid(...TENANT_TYPES)
    .default("business")
    .messages({
        "string.base": "El tipo de cuenta debe ser un texto válido",
        "string.empty": "El tipo de cuenta es requerido",
        "any.only": "El tipo de cuenta debe ser 'business' o 'individual'",
    });

const name = Joi.string()
    .trim()
    .min(2)
    .max(255)
    .required()
    .messages({
        "string.base": "El nombre comercial debe ser un texto válido",
        "string.empty": "El nombre comercial es requerido",
        "string.min": "El nombre comercial debe tener al menos 2 caracteres",
        "string.max": "El nombre comercial no puede superar los 255 caracteres",
        "any.required": "El nombre comercial es requerido",
    });

const legalName = Joi.string()
    .trim()
    .max(255)
    .optional()
    .allow(null, "")
    .messages({
        "string.base": "La razón social debe ser un texto válido",
        "string.max": "La razón social no puede superar los 255 caracteres",
    });

const taxId = Joi.string()
    .trim()
    .max(30)
    .optional()
    .allow(null, "")
    .custom((value, helpers) => {
        if (!value) return value;

        const normalized = normalizeTaxId(value);
        if (!normalized) {
            return helpers.error("taxId.invalid");
        }

        return normalized;
    })
    .messages({
        "string.base": "El RNC o cédula debe ser un texto válido",
        "string.max": "Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido",
        "taxId.invalid": "Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido",
    });

const phone = Joi.string()
    .trim()
    .max(30)
    .optional()
    .allow(null, "")
    .pattern(/^\+?[\d\s().-]+$/)
    .custom((value, helpers) => {
        if (!value) return value;

        const digits = value.replace(/\D/g, "");
        if (digits.length < 7 || digits.length > 15) {
            return helpers.error("phone.invalid");
        }

        return value;
    })
    .messages({
        "string.base": "El teléfono debe ser un texto válido",
        "string.max": "El teléfono no puede superar los 30 caracteres",
        "string.pattern.base": "Ingresa un número de teléfono válido",
        "phone.invalid": "Ingresa un número de teléfono válido",
    });

const address = Joi.string()
    .trim()
    .max(255)
    .optional()
    .allow(null, "")
    .messages({
        "string.base": "La dirección debe ser un texto válido",
        "string.max": "La dirección no puede superar los 255 caracteres",
    });

const currency = Joi.string()
    .trim()
    .uppercase()
    .valid(...SUPPORTED_CURRENCIES)
    .default("DOP")
    .messages({
        "string.base": "La moneda debe ser un texto válido",
        "string.empty": "La moneda es requerida",
        "any.only": "La moneda debe ser 'DOP' o 'USD'",
    });

const timezone = Joi.string()
    .trim()
    .max(64)
    .valid(...SUPPORTED_TIMEZONES)
    .default("America/Santo_Domingo")
    .messages({
        "string.base": "La zona horaria debe ser un texto válido",
        "string.empty": "La zona horaria es requerida",
        "string.max": "La zona horaria no puede superar los 64 caracteres",
        "any.only": "La zona horaria no es válida",
    });

const taxRate = Joi.number()
    .min(0)
    .max(100)
    .default(0)
    .custom((value, helpers) => {
        if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-8) {
            return helpers.error("taxRate.decimals");
        }

        return value;
    })
    .messages({
        "number.base": "La tasa de impuesto debe ser un número válido",
        "number.min": "La tasa de impuesto no puede ser menor a 0",
        "number.max": "La tasa de impuesto no puede superar 100",
        "taxRate.decimals": "La tasa de impuesto puede tener como máximo 2 decimales",
    });

export default class TenantsValidator {
    static create = Joi.object({
        type,
        name,
        legalName,
        taxId,
        phone,
        address,
        currency,
        timezone,
        taxRate,
    });
}

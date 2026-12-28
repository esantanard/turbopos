import Joi from "joi";
/*const strongPassword = Joi.string()
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}$/)
    .required()
    .messages({
        "string.empty": "La contraseña es requerida",
        "any.required": "La contraseña es requerida",
        "string.pattern.base":
            "La contraseña debe tener entre 8 y 72 caracteres, sin espacios, e incluir mayúscula, minúscula, número y un carácter especial",
    });*/

const strongPassword =
    Joi.string().min(8).max(72) // bcrypt ignora lo que pase de 72 bytes
        .required()
        .custom((value, helpers) => (/\s/.test(value) ? helpers.error("password.spaces") : value))
        .custom((value, helpers) => (!/[a-z]/.test(value) ? helpers.error("password.lowercase") : value))
        .custom((value, helpers) => (!/[A-Z]/.test(value) ? helpers.error("password.uppercase") : value))
        .custom((value, helpers) => (!/\d/.test(value) ? helpers.error("password.number") : value))
        .custom((value, helpers) =>
            !/[^A-Za-z0-9\s]/.test(value) ? helpers.error("password.special") : value
        )
        .messages({
            "string.base": "La contraseña debe ser un texto válido",
            "string.empty": "La contraseña es requerida",
            "string.min": "La contraseña debe tener al menos 8 caracteres",
            "string.max": "La contraseña no puede superar los 72 caracteres",
            "any.required": "La contraseña es requerida",
            "password.spaces": "La contraseña no puede contener espacios",
            "password.lowercase": "Debe incluir al menos una letra minúscula",
            "password.uppercase": "Debe incluir al menos una letra mayúscula",
            "password.number": "Debe incluir al menos un número",
            "password.special": "Debe incluir al menos un carácter especial",
        });

const email =
    Joi.string().trim().lowercase().max(254).email().required().messages({
        "string.email": "El correo no es válido",
        "string.empty": "El correo es requerido",
        "any.required": "El correo es requerido",
    });

const name = Joi.string().trim().min(3).max(50).required().messages({
    "string.empty": "El nombre es requerido",
    "string.min": "El nombre debe minimo contener 3 caracteres",
    "any.required": "El nombre es requerido",
});

const token = Joi.string()
    .hex()
    .length(64)
    .required()
    .messages({
        "string.empty": "Token requerido",
        "any.required": "Token requerido",
        "string.hex": "Token invalido",
        "string.length": "Token invalido"
    });


export default class AuthValidator {
    static login = Joi.object({
        email: email,
        password: strongPassword
    });
    static register = Joi.object({
        name: name,
        email: email,
        password: strongPassword,
        confirmPassword: Joi.valid(Joi.ref('password')).required().messages({ "any.only": "Las contraseñas no coinciden", "any.required": "Confirma tu contraseña" }),
        companyName: Joi.string().trim().max(255).optional().allow(null, '').messages({
            "string.base": "El nombre de la empresa debe ser un texto válido",
            "string.max": "El nombre de la empresa no puede superar los 255 caracteres",
        }),
        taxId: Joi.string().trim().max(11).optional().allow(null, '').pattern(/^(\d{9}|\d{11})$/).messages({
            "string.base": "El RNC o cédula debe ser un texto válido",
            "string.max": "Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido",
            "string.pattern.base": "Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido",
        })
    });
    static reset = Joi.object({
        password: strongPassword,
        confirmPassword: Joi.valid(Joi.ref('password')).required().messages({ "any.only": "Las contraseñas no coinciden", "any.required": "Confirma tu contraseña" }),
        token
    })
    static verify = Joi.object({
        token
    })
    static resendVerification = Joi.object({
        token: Joi.string()
            .hex()
            .length(64)
            .optional()
            .messages({
                "string.hex": "Token invalido",
                "string.length": "Token invalido"
            }),
        email: Joi.string().trim().lowercase().max(254).email().optional().messages({
            "string.email": "El correo no es válido",
        })
    }).xor('token', 'email')
    static verifyRecoverToken = Joi.object({
        token
    })
    static forgot = Joi.object({
        email: email,
    });
}
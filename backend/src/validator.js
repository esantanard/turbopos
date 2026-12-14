import Joi from "joi";

const schema = Joi.object({
    email: Joi.string().email({
        minDomainSegments: 2
    }).required(),
    password: Joi.string().pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}$/)
        .required()
        .messages({
            "string.empty": "La contraseña es requerida",
            "any.required": "La contraseña es requerida",
            "string.pattern.base":
                "La contraseña debe tener entre 8 y 72 caracteres, sin espacios, e incluir mayúscula, minúscula, número y un carácter especial",
        })
})

export default class Validation {
    static login = (req, res, next) => {
        const body = req.body;
        const { error, value } = schema.validate(body);
        if (error) return res.status(400).send({ error })
        next();
    }
}
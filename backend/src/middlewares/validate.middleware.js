const validatorMiddleware = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true
        })

        if (error) {
            const errors = error.details.reduce((acc, detail) => {
                const key = detail.path.join('.') || detail.context?.key || "general";

                if (!acc[key]) {
                    acc[key] = detail.message
                }

                return acc;
            }, {});

            return res.status(400).json({
                ok: false,
                errors
            })
        }
        req.body = value;
        return next();
    }
}

export default validatorMiddleware
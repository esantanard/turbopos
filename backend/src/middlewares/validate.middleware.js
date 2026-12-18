const validatorMiddleware = (schema, source = "body") => {
    return (req, res, next) => {
        const input = source === "query" ? req.query : req.body;
        const { error, value } = schema.validate(input, {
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
        if (source === "query") {
            req.validatedQuery = value
        } else {
            req.body = value;
        }
        return next();
    }
}

export default validatorMiddleware
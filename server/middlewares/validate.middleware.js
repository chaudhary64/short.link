function validate(source, schema, { includeFormErrors = false } = {}) {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const { fieldErrors, formErrors } = result.error.flatten();
      const useFormErrors = includeFormErrors && !Object.keys(fieldErrors).length;
      return res.status(400).json({
        message: "Validation failed",
        errors: useFormErrors ? formErrors : fieldErrors,
      });
    }

    // Express 5 exposes query through a getter.
    if (source === "query") req.validatedQuery = result.data;
    else req[source] = result.data;
    next();
  };
}

export const validateBody = (schema, options) => validate("body", schema, options);
export const validateParams = (schema) => validate("params", schema);
export const validateQuery = (schema) => validate("query", schema);

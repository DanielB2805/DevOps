import { AppError } from './error.js';

// schema = z.object({ body?, query?, params? })
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    }));
    return next(new AppError('Validation failed', 400, details));
  }

  req.body = result.data.body ?? req.body;
  // In Express 5, req.query is read-only, so don't reassign it.
  // Read parsed values from req.validated instead if needed.
  req.validated = result.data;
  next();
};

export default validate;

class AppError extends Error {
  constructor(message, status = 500, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  // Malformed JSON body from express.json()
  if (err.type === 'entity.parse.failed') {
    err = new AppError('Invalid JSON body', 400);
  }

  if (err.name === 'MulterError') {
    err =
      err.code === 'LIMIT_FILE_SIZE'
        ? new AppError('File too large', 413)
        : new AppError('Invalid file upload', 400);
  }

  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';

  // Hide internals of unexpected errors in production
  const message = status === 500 && isProd ? 'Internal server error' : err.message;

  if (status === 500) console.error(err); // log server-side only

  // `details` only for validation errors (docs/API.md, Errors)
  const error = { message };
  if (err.details?.length) error.details = err.details;
  res.status(status).json({ error });
}

export { AppError, notFound, errorHandler };

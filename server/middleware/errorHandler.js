const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose ValidationError
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join(', ');
  }

  // Mongoose CastError (bad ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB Duplicate Key Error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'Resource';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  }

  // JWT Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token has expired';
  }

  // Express-validator errors (passed manually)
  if (err.type === 'validation' && err.errors) {
    statusCode = 422;
    message = err.errors.map((e) => e.msg).join(', ');
  }

  if (statusCode >= 500) {
    let safeMessage = String(err.message || 'Unknown error')
      .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted MongoDB connection string]')
      .replace(/(password|pwd)=\S+/gi, '$1=[redacted]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted email]');
    for (const secret of [process.env.MONGODB_URI, process.env.JWT_SECRET, process.env.SMTP_PASS, process.env.SMTP_USER]) {
      if (secret) safeMessage = safeMessage.replaceAll(secret, '[redacted]');
    }
    console.error(`[API ${statusCode}] ${req.method} ${req.path}: ${err.name}: ${safeMessage}`);
    message = 'An unexpected server error occurred';
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;

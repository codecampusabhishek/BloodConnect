function errorHandler(err, req, res, next) {
  console.error('[API Error]', err.stack || err.message || err);

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : (err.statusCode || err.status || 500);
  const isProd = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
  const safeMessage = isProd && statusCode >= 500
    ? 'Internal Server Error'
    : (err.message || 'Internal Server Error');

  res.status(statusCode).json({
    success: false,
    message: safeMessage,
    errors: isProd ? null : (err.errors || null)
  });
}

module.exports = errorHandler;

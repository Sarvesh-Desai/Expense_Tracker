const originGuard = (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();

  const allowedOrigin = new URL(process.env.CLIENT_URL || 'http://localhost:5173').origin;
  const requestOrigin = req.get('origin');
  if (requestOrigin !== allowedOrigin) {
    return res.status(403).json({ success: false, message: 'Request origin is not allowed' });
  }
  next();
};

module.exports = originGuard;

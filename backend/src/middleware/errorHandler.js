// Centralized error handler. Logs full detail server-side, returns a friendly
// message to the client, and never leaks secrets or stack traces.
function errorHandler(err, req, res, next) {
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.stack || err.message);

  const status = err.statusCode || 500;
  const message =
    status === 500 ? 'Something went wrong on our end. Please try again.' : err.message || 'Request failed.';

  res.status(status).json({ error: message });
}

function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFound };

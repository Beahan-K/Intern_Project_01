/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ValidationError') {
    const details = {};
    for (const [field, errorObj] of Object.entries(err.errors || {})) {
      details[field] = errorObj.message;
    }
    const firstMessage = Object.values(details)[0] || 'Validation failed.';
    return res.status(400).json({ error: firstMessage, details });
  }

  if (err?.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    const friendly =
      duplicateField === 'email'
        ? 'An account or student with this email already exists.'
        : duplicateField === 'studentCode'
          ? 'A student with this Student ID code already exists.'
          : `Duplicate value for ${duplicateField}.`;
    return res.status(409).json({
      error: friendly,
      details: { [duplicateField]: friendly },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format.' });
  }

  const status = err.statusCode || 500;
  const message = status >= 500 ? 'Internal server error.' : err.message;
  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err);
  }
  return res.status(status).json({ error: message });
}

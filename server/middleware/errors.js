// middleware/errors.js - the two handlers that must be registered LAST

// Any request that did not match a route
export const notFound = (req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
};

// Central error handler - Express 5 also forwards rejected promises from async handlers.
// Controllers throw errors with a `status` field (400/401/403/404/409) for expected cases.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    // Broken JSON in the request body
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Request body is not valid JSON' });
    }
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
};

// controllers/healthController.js
import { checkConnection } from '../db.js';

// GET /api/health - 200 when the API and MySQL are up, 503 when MySQL is down
export const getHealth = async (req, res) => {
    const dbConnected = await checkConnection();
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? 'ok' : 'degraded',
        service: 'teamboard-api',
        database: dbConnected ? 'connected' : 'unavailable',
        time: new Date().toISOString(),
    });
};

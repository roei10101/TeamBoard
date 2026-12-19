// db.js - ONE connection pool for the whole server
// Settings come from .env (see .env.example), loaded by: node --env-file-if-exists=.env
import mysql from 'mysql2/promise';

export const DB_NAME = process.env.DB_NAME ?? 'teamboard';

export const pool = mysql.createPool({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: DB_NAME,
    connectionLimit: 10,
    timezone: '+02:00',      // DATETIME values in Israel time (matches the overdue calculation)
    dateStrings: ['DATE'],   // DATE columns (due_date) come back as 'YYYY-MM-DD', not shifted by the time zone
    decimalNumbers: true,
});

// Returns true when MySQL answers. Used at startup and by GET /api/health.
export const checkConnection = async () => {
    try {
        await pool.query('SELECT 1');
        return true;
    } catch {
        return false;
    }
};

// Runs fn(connection) inside BEGIN / COMMIT and rolls back on any error.
// Used for every write that must also insert rows into activity_log.
export const withTransaction = async (fn) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const result = await fn(conn);
        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
};

// server.js - entry point
// Run: npm run dev  ->  http://localhost:3000/api/health
import app from './app.js';
import { checkConnection, DB_NAME } from './db.js';

const PORT = Number(process.env.PORT ?? 3000);

app.listen(PORT, async () => {
    console.log(`TeamBoard API running on http://localhost:${PORT}/api`);
    if (await checkConnection()) {
        console.log(`Connected to MySQL database "${DB_NAME}"`);
    } else {
        // The API keeps running so /api/health can report the problem
        console.warn('Could not connect to MySQL - check that it is running and that the values in .env are correct.');
    }
});

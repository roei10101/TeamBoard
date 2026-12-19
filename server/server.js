// server.js - entry point
// Run: npm run dev  ->  http://localhost:3000/api/health
import app from './app.js';

const PORT = Number(process.env.PORT ?? 3000);

app.listen(PORT, () => {
    console.log(`TeamBoard API running on http://localhost:${PORT}/api`);
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        // Requests to /api go to the Express server, so the client can use relative URLs
        // and there is no CORS setup in development.
        proxy: {
            '/api': 'http://localhost:3000',
        },
    },
});

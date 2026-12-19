// app.js - builds the Express application (no listen here, so it can be tested)
import express from 'express';
import { logger } from './middleware/logger.js';
import { notFound, errorHandler } from './middleware/errors.js';
import healthRouter from './routes/health.js';

const app = express();

app.use(logger);
app.use(express.json());

app.use('/api/health', healthRouter);

// Must be the last two
app.use(notFound);
app.use(errorHandler);

export default app;

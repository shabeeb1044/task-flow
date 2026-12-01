import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env';
import { corsOptions } from './config/cors';
import apiRouter from './routes';
import { sanitizeRequest } from './middleware/sanitize';
import { notFoundHandler } from './middleware/notFoundHandler';
import { errorHandler } from './middleware/errorHandler';

const app: Application = express();

// Trust first reverse proxy for accurate rate-limiting IP detection
app.set('trust proxy', 1);

// Disable Express fingerprinting header
app.disable('x-powered-by');

// Security HTTP headers
app.use(helmet());

// Cross-Origin Resource Sharing restricted to CLIENT_URL
app.use(cors(corsOptions));

// Request payload parsers with size limits
app.use(express.json({ limit: env.JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: env.JSON_BODY_LIMIT }));

// Strip MongoDB NoSQL injection operators ($gt, $ne, dotted paths)
app.use(sanitizeRequest);

// API Routes
app.use('/api', apiRouter);

// 404 & Global Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

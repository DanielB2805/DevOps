import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { UPLOAD_DIR } from './config/uploads.js';
import { trustProxyHops } from './config/env.js';

const app = express();

// Behind Render's proxy every request comes from the proxy's IP. Trusting the proxy hops makes
// req.ip the visitor's IP again, otherwise all visitors share one rate limit (D-17, TRUST_PROXY).
app.set('trust proxy', trustProxyHops());

// Security headers (A-18). Images in /uploads are loaded by the frontend from another origin
// (localhost:5173 -> :3000), so they must stay embeddable cross-origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
// The largest real request (a long recipe) is far below this
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/uploads', express.static(UPLOAD_DIR));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;

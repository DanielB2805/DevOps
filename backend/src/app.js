import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { UPLOAD_DIR } from './config/uploads.js';

const app = express();

// app.set('trust proxy', 1); // enable only if deployed behind a proxy, so rate limiting sees real IPs
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/uploads', express.static(UPLOAD_DIR));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;

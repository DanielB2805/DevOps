import express from 'express';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.use(express.json());
app.use(routes);

app.use(notFound);
app.use(errorHandler);

export default app;
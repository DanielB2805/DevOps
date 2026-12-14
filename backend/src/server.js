import app from './app.js';
import { assertEnv } from './config/env.js';

// Refuse to start with a missing or weak setting (e.g. the placeholder JWT secret)
assertEnv();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}\nhttp://localhost:${PORT}/`));

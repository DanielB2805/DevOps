import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Locally, DATABASE_URL for the tests comes from .env.test (NOT from .env, so the dev database stays safe).
// In GitHub Actions there is no such file: the workflow sets DATABASE_URL itself.
if (existsSync('.env.test')) process.loadEnvFile('.env.test');

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/unit/setup.js'],
    // All test files share one database, so they must run one after another
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret',
      CLIENT_ORIGIN: 'http://localhost:5173',
    },
  },
});

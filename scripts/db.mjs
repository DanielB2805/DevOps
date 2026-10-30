// Starts the local database in one step: checks the .env files, starts Docker
// if needed, brings up the db container and waits until it is healthy.
//
// Usage (from the repository root):
//   node scripts/db.mjs              start the database
//   node scripts/db.mjs --migrate    also run Prisma migrations (in Docker)
//   node scripts/db.mjs --studio     also open Prisma Studio afterwards
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const backend = join(root, 'backend');
const args = new Set(process.argv.slice(2));

const DOCKER_DESKTOP_WIN = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe';
const DOCKER_START_TIMEOUT_MS = 120_000;

function step(message) {
  console.log(`\n> ${message}`);
}

function fail(message) {
  console.error(`\nError: ${message}`);
  process.exit(1);
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { cwd: root, stdio: 'inherit', ...options });
  if (result.error) fail(`could not run "${command}": ${result.error.message}`);
  return result.status === 0;
}

function parseEnv(file) {
  const env = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}

function checkEnvFiles() {
  step('Checking .env files');
  const rootEnvFile = join(root, '.env');
  if (!existsSync(rootEnvFile)) {
    fail(
      '".env" is missing in the repository root. Copy ".env.example" to ".env" and fill in the values.',
    );
  }

  const databaseUrl = parseEnv(rootEnvFile).DATABASE_URL;
  if (!databaseUrl) fail('DATABASE_URL is not set in the root ".env".');

  // Prisma reads DATABASE_URL from backend/.env, so it must match the root .env.
  const backendEnvFile = join(backend, '.env');
  if (!existsSync(backendEnvFile)) {
    writeFileSync(backendEnvFile, `DATABASE_URL="${databaseUrl}"\n`);
    console.log('Created "backend/.env" with the DATABASE_URL from the root ".env".');
  } else if (parseEnv(backendEnvFile).DATABASE_URL !== databaseUrl) {
    fail('DATABASE_URL in "backend/.env" differs from the root ".env". Make them identical.');
  } else {
    console.log('OK');
  }
}

function dockerIsRunning() {
  return spawnSync('docker', ['info'], { stdio: 'ignore' }).status === 0;
}

function ensureDocker() {
  step('Checking Docker');
  if (spawnSync('docker', ['--version'], { stdio: 'ignore' }).error) {
    fail('Docker is not installed or not on the PATH.');
  }
  if (dockerIsRunning()) {
    console.log('OK');
    return;
  }

  if (process.platform !== 'win32' || !existsSync(DOCKER_DESKTOP_WIN)) {
    fail('Docker is not running. Start Docker and try again.');
  }

  console.log('Starting Docker Desktop, this can take a minute...');
  spawnSync('cmd', ['/c', 'start', '', DOCKER_DESKTOP_WIN], { stdio: 'ignore' });

  const deadline = Date.now() + DOCKER_START_TIMEOUT_MS;
  while (!dockerIsRunning()) {
    if (Date.now() > deadline)
      fail('Docker Desktop did not start in time. Start it manually and try again.');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
  }
  console.log('OK');
}

function startDatabase() {
  step('Starting the database container');
  // --wait blocks until the healthcheck in docker-compose.yml reports healthy.
  if (!run('docker', ['compose', 'up', 'db', '-d', '--wait'])) {
    fail('The database did not become healthy. Check "docker compose logs db".');
  }
}

function migrate() {
  step('Running Prisma migrations (in Docker)');
  if (!run('docker', ['compose', 'run', '--rm', 'migrate'])) fail('Migration failed.');
}

function studio() {
  step('Opening Prisma Studio (Ctrl+C to stop)');
  run('npm', ['run', 'studio'], { cwd: backend, shell: true });
}

checkEnvFiles();
ensureDocker();
startDatabase();
if (args.has('--migrate')) migrate();
console.log('\nDatabase is running.');
if (args.has('--studio')) studio();

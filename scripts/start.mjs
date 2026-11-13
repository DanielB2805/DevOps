// Starts the database, backend, and frontend development servers together.
//
// Usage (from the repository root):
//   node scripts/start.mjs
//   node scripts/start.mjs --migrate
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDirectory = dirname(fileURLToPath(import.meta.url));
const root = join(scriptsDirectory, '..');
const backend = join(root, 'backend');
const frontend = join(root, 'frontend');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [];
let shuttingDown = false;

function stopChildren(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) child.kill();
  }

  process.exit(exitCode);
}

console.log('Starting the database...');
const database = spawnSync(
  process.execPath,
  [join(scriptsDirectory, 'db.mjs'), ...process.argv.slice(2)],
  { cwd: root, stdio: 'inherit' },
);

if (database.error) {
  console.error(`Could not start the database: ${database.error.message}`);
  process.exit(1);
}

if (database.status !== 0) {
  process.exit(database.status ?? 1);
}

function startServer(name, cwd) {
  const child = spawn(npmCommand, ['run', 'dev'], {
    cwd,
    env: process.env,
    shell: process.platform === 'win32',
    stdio: 'inherit',
  });

  child.on('error', (error) => {
    console.error(`Could not start the ${name}: ${error.message}`);
    stopChildren(1);
  });

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    const reason = signal ? `signal ${signal}` : `code ${code ?? 1}`;
    console.error(`The ${name} stopped with ${reason}.`);
    stopChildren(code ?? 1);
  });

  children.push(child);
}

console.log('\nStarting the backend and frontend...');
startServer('backend', backend);
startServer('frontend', frontend);
console.log('Backend and frontend are running. Press Ctrl+C to stop them.');

process.on('SIGINT', () => stopChildren(0));
process.on('SIGTERM', () => stopChildren(0));

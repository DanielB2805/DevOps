// Checks the environment once when the server starts (server.js), so a missing or weak
// setting stops the deploy with a clear message instead of failing later at runtime.

// The placeholder from .env.example: anyone who knows it could sign their own login tokens
const PLACEHOLDER_SECRETS = ['secret_access_token_value', 'change-me'];
const MIN_SECRET_LENGTH = 32; // HS256 uses a 256-bit key

// How many proxies sit in front of the app (0 = none). Defaults to 1 in production (Render).
export function trustProxyHops(env = process.env) {
  if (env.TRUST_PROXY === undefined || env.TRUST_PROXY === '') {
    return env.NODE_ENV === 'production' ? 1 : 0;
  }
  return Number(env.TRUST_PROXY);
}

// Returns a list of problems; empty when everything is fine
export function envProblems(env = process.env) {
  const problems = [];

  for (const name of ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'CLIENT_ORIGIN']) {
    if (!env[name]) problems.push(`${name} is not set`);
  }

  const secret = env.JWT_ACCESS_SECRET;
  if (secret && PLACEHOLDER_SECRETS.includes(secret)) {
    problems.push('JWT_ACCESS_SECRET is still the placeholder from .env.example');
  } else if (secret && secret.length < MIN_SECRET_LENGTH) {
    problems.push(`JWT_ACCESS_SECRET must be at least ${MIN_SECRET_LENGTH} characters long`);
  }

  if (env.CLIENT_ORIGIN === '*') {
    problems.push('CLIENT_ORIGIN must be the frontend URL, not "*"');
  }

  const hops = trustProxyHops(env);
  if (!Number.isInteger(hops) || hops < 0) {
    problems.push('TRUST_PROXY must be a whole number (how many proxies are in front of the app)');
  }

  return problems;
}

export function assertEnv(env = process.env) {
  const problems = envProblems(env);
  if (problems.length > 0) {
    const hint =
      "Generate a secret with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"";
    throw new Error(`Invalid environment:\n  - ${problems.join('\n  - ')}\n${hint}`);
  }
}

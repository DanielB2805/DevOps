import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app.js';
import { assertEnv, envProblems, trustProxyHops } from '../../src/config/env.js';
import { isOwnImageUrl } from '../../src/services/storage.service.js';
import { createUser } from './helpers.js';

describe('security headers (helmet, A-18)', () => {
  it('sends the basic security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['strict-transport-security']).toMatch(/max-age=/);
    expect(res.headers['content-security-policy']).toMatch(/default-src 'self'/);
    expect(res.headers).not.toHaveProperty('x-powered-by'); // don't advertise Express
  });

  it('lets the frontend (another origin) embed uploaded images', async () => {
    const res = await request(app).get('/uploads/does-not-exist.png');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
  });
});

describe('access tokens', () => {
  it('rejects a token signed with the right secret but another algorithm', async () => {
    const user = await createUser();
    const token = jwt.sign({ sub: user.id }, process.env.JWT_ACCESS_SECRET, {
      algorithm: 'HS512',
    });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('rejects an unsigned token (alg "none")', async () => {
    const user = await createUser();
    const token = jwt.sign({ sub: user.id }, null, { algorithm: 'none' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

describe('request size', () => {
  it('answers a JSON body over 100 kB with 413', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@test.com', password: 'x'.repeat(110 * 1024) });
    expect(res.status).toBe(413);
  });
});

describe('environment check (server start)', () => {
  const valid = {
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    CLIENT_ORIGIN: 'http://localhost:5173',
  };

  it('accepts a complete environment', () => {
    expect(envProblems(valid)).toEqual([]);
    expect(() => assertEnv(valid)).not.toThrow();
  });

  it.each([
    ['a missing JWT secret', { JWT_ACCESS_SECRET: undefined }, /JWT_ACCESS_SECRET is not set/],
    ['the placeholder secret', { JWT_ACCESS_SECRET: 'secret_access_token_value' }, /placeholder/],
    ['a short secret', { JWT_ACCESS_SECRET: 'a'.repeat(31) }, /at least 32/],
    ['a missing CLIENT_ORIGIN', { CLIENT_ORIGIN: '' }, /CLIENT_ORIGIN is not set/],
    ['CLIENT_ORIGIN "*"', { CLIENT_ORIGIN: '*' }, /not "\*"/],
    ['a missing DATABASE_URL', { DATABASE_URL: undefined }, /DATABASE_URL is not set/],
    ['TRUST_PROXY that is no number', { TRUST_PROXY: 'yes' }, /TRUST_PROXY/],
    ['a negative TRUST_PROXY', { TRUST_PROXY: '-1' }, /TRUST_PROXY/],
  ])('refuses to start with %s', (_, change, message) => {
    expect(() => assertEnv({ ...valid, ...change })).toThrow(message);
  });

  it('trusts no proxy locally and one in production, unless TRUST_PROXY says otherwise', () => {
    expect(trustProxyHops({})).toBe(0);
    expect(trustProxyHops({ NODE_ENV: 'production' })).toBe(1);
    expect(trustProxyHops({ NODE_ENV: 'production', TRUST_PROXY: '2' })).toBe(2);
    expect(trustProxyHops({ NODE_ENV: 'production', TRUST_PROXY: '' })).toBe(1); // empty = default
  });
});

describe('isOwnImageUrl (coverUrl)', () => {
  const cloudinary = 'cloudinary://key:secret@mycloud';
  const own = 'https://res.cloudinary.com/mycloud/image/upload/v1/recipes/abc.webp';

  it('accepts images saved by saveImage()', () => {
    expect(isOwnImageUrl('/uploads/recipes/9f8e7d-1a2b.webp')).toBe(true);
    expect(isOwnImageUrl(own, cloudinary)).toBe(true);
  });

  it.each([
    ['another site', 'https://evil.example/pixel.png'],
    ['a path leaving /uploads', '/uploads/../../etc/passwd.png'],
    ['a protocol-relative URL', '//evil.example/uploads/recipes/a.png'],
    ['a file that is no image', '/uploads/recipes/a.svg'],
    ['another Cloudinary account', 'https://res.cloudinary.com/evil/image/upload/a.png'],
    [
      '"../" out of our account',
      'https://res.cloudinary.com/mycloud/image/upload/../../../evil/a.png',
    ],
    [
      '"%2e%2e/" out of our account',
      'https://res.cloudinary.com/mycloud/image/upload/%2e%2e/%2e%2e/%2e%2e/evil/a.png',
    ],
    ['a look-alike host', 'https://res.cloudinary.com.evil.example/mycloud/image/upload/a.png'],
    ['plain http', 'http://res.cloudinary.com/mycloud/image/upload/a.png'],
  ])('rejects %s', (_, url) => {
    expect(isOwnImageUrl(url, cloudinary)).toBe(false);
  });

  it('rejects Cloudinary URLs when Cloudinary is not used (local development)', () => {
    expect(isOwnImageUrl(own, undefined)).toBe(false);
  });
});

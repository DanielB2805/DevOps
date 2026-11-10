import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { AppError, errorHandler } from '../../src/middleware/error.js';

describe('GET /api/health (A-01)', () => {
  it('returns 200 and status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('error format (A-02)', () => {
  it('returns unknown routes as a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({
      error: { message: expect.stringContaining('/api/does-not-exist'), details: [] },
    });
  });

  it('returns a malformed JSON body as a JSON 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{ this is not json');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'Invalid JSON body', details: [] } });
  });
});

describe('errorHandler', () => {
  const run = (err) => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    errorHandler(err, {}, res, vi.fn());
    return res;
  };

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // keep test output clean
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('hides the message of unexpected errors in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = run(new Error('database password is hunter2'));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'Internal server error', details: [] },
    });
  });

  it('never sends a stack trace, in production or in development', () => {
    for (const env of ['production', 'development']) {
      vi.stubEnv('NODE_ENV', env);
      const res = run(new Error('boom'));
      expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/stack|at .*\.js/i);
    }
  });

  it('keeps status, message and details of an AppError', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = run(new AppError('Nope', 409, [{ path: 'email', message: 'taken' }]));
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'Nope', details: [{ path: 'email', message: 'taken' }] },
    });
  });
});

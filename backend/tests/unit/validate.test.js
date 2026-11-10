import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import validate from '../../src/middleware/validate.js';
import { AppError } from '../../src/middleware/error.js';

const schema = z.object({
  body: z.object({ name: z.string().trim().min(2), age: z.number().optional() }),
  query: z.object({ page: z.coerce.number().default(1) }),
});

describe('validate(schema) (A-03)', () => {
  it('calls next() without error and replaces req.body with the parsed data', () => {
    const req = { body: { name: '  Anna  ', extra: 'removed' }, query: {}, params: {} };
    const next = vi.fn();
    validate(schema)(req, {}, next);
    expect(next).toHaveBeenCalledWith(); // no argument = no error
    expect(req.body).toEqual({ name: 'Anna' }); // trimmed, unknown keys removed
    expect(req.validated.query.page).toBe(1); // defaults and coercion land in req.validated
  });

  it('calls next() with a 400 AppError that lists every problem', () => {
    const req = { body: { name: 'A', age: 'x' }, query: {}, params: {} };
    const next = vi.fn();
    validate(schema)(req, {}, next);

    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect(err.status).toBe(400);
    expect(err.details.map((d) => d.path).sort()).toEqual(['body.age', 'body.name']);
  });
});

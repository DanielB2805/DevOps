import { z } from 'zod';

// ?page=1&limit=12, max limit 50 (docs/API.md, Pagination)
export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
};

export const pageArgs = ({ page, limit }) => ({ skip: (page - 1) * limit, take: limit });

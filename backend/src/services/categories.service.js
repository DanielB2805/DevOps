import { prisma } from '../config/prisma.js';

// Sorted by type first, so the frontend can group meal / diet / dish without sorting again
export async function listCategories({ type }) {
  return prisma.category.findMany({
    where: type ? { type } : undefined,
    select: { id: true, name: true, slug: true, type: true },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });
}

import { z } from 'zod';

// A malformed id can't exist, so callers answer it with 404 like any other unknown id
export const isUuid = (id) => z.guid().safeParse(id).success;

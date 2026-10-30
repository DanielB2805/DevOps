import path from 'node:path';
import { fileURLToPath } from 'node:url';

// <backend>/uploads  (this file lives in <backend>/src/config)
export const UPLOAD_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../uploads',
);

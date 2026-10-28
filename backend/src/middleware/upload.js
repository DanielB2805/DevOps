import multer from 'multer';
import { AppError } from './error.js';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

// Usage: router.post('/', requireAuth, uploadImage('avatar', 2), controller)
// The file ends up in req.file.buffer (kept in memory, saved later by storage.service).
export const uploadImage = (fieldName, maxMB) =>
    multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: maxMB * 1024 * 1024, files: 1 },
        fileFilter: (req, file, cb) => {
            if (!ALLOWED_MIME.includes(file.mimetype)) {
                return cb(new AppError('Only JPEG, PNG or WebP images are allowed', 400));
            }
            cb(null, true);
        },
    }).single(fieldName);
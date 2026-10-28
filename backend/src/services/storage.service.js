import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import { UPLOAD_DIR } from '../config/uploads.js';
import { AppError } from '../middleware/error.js';

const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Saves an image buffer and returns its public path, e.g. "/uploads/avatars/<uuid>.png".
// `folder` must be a constant from our code ("avatars", "recipes"), never user input.
export async function saveImage(buffer, folder) {
    // Check the real file content, not the client-sent mimetype or filename
    const type = await fileTypeFromBuffer(buffer);
    const ext = type && EXTENSIONS[type.mime];
    if (!ext) throw new AppError('Only JPEG, PNG or WebP images are allowed', 400);

    const dir = path.join(UPLOAD_DIR, folder);
    await mkdir(dir, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    await writeFile(path.join(dir, filename), buffer);
    return `/uploads/${folder}/${filename}`;
}

export async function deleteImage(publicPath) {
    if (!publicPath?.startsWith('/uploads/')) return;
    const file = path.resolve(UPLOAD_DIR, publicPath.slice('/uploads/'.length));
    if (!file.startsWith(UPLOAD_DIR + path.sep)) return; // path traversal guard
    await unlink(file).catch(() => { }); // already gone is fine
}
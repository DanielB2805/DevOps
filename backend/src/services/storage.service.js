import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { fileTypeFromBuffer } from 'file-type';
import { UPLOAD_DIR } from '../config/uploads.js';
import { AppError } from '../middleware/error.js';

const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// In production (Render) images go to Cloudinary, because the server has no permanent disk.
// Without CLOUDINARY_URL (local development, tests) they are saved in backend/uploads as before.
const useCloudinary = Boolean(process.env.CLOUDINARY_URL);

// Saves an image buffer and returns its public URL, e.g. "/uploads/avatars/<uuid>.png"
// or "https://res.cloudinary.com/...".
// `folder` must be a constant from our code ("avatars", "recipes"), never user input.
export async function saveImage(buffer, folder) {
  // Check the real file content, not the client-sent mimetype or filename
  const type = await fileTypeFromBuffer(buffer);
  const ext = type && EXTENSIONS[type.mime];
  if (!ext) throw new AppError('Only JPEG, PNG or WebP images are allowed', 400);

  if (useCloudinary) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder }, (error, res) => (error ? reject(error) : resolve(res)))
        .end(buffer);
    });
    return result.secure_url;
  }

  const dir = path.join(UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  await writeFile(path.join(dir, filename), buffer);
  return `/uploads/${folder}/${filename}`;
}

// Is `url` an image that saveImage() could have returned? Used for coverUrl, so a recipe can't
// show an image from someone else's server (which could log the IP of every visitor).
// Local: "/uploads/<folder>/<name>.<ext>". Cloudinary: only our own account (CLOUDINARY_URL is
// "cloudinary://<key>:<secret>@<cloud name>").
const LOCAL_IMAGE = /^\/uploads\/[a-z-]+\/[\w-]+\.(jpg|png|webp)$/;

export function isOwnImageUrl(url, cloudinaryUrl = process.env.CLOUDINARY_URL) {
  if (LOCAL_IMAGE.test(url)) return true;
  if (!cloudinaryUrl || !URL.canParse(url)) return false;
  const cloudName = new URL(cloudinaryUrl).hostname;
  // Parsed like the browser does it, so "../" or "%2e%2e/" can't lead to another account
  const { origin, pathname } = new URL(url);
  return (
    origin === 'https://res.cloudinary.com' && pathname.startsWith(`/${cloudName}/image/upload/`)
  );
}

export async function deleteImage(publicPath) {
  if (useCloudinary && publicPath?.startsWith('https://res.cloudinary.com/')) {
    // ".../upload/v123/avatars/abc.png" → public ID "avatars/abc"
    const publicId = publicPath
      .split('/upload/')[1]
      ?.replace(/^v\d+\//, '')
      .replace(/\.\w+$/, '');
    if (publicId) await cloudinary.uploader.destroy(publicId).catch(() => {}); // already gone is fine
    return;
  }

  if (!publicPath?.startsWith('/uploads/')) return;
  const file = path.resolve(UPLOAD_DIR, publicPath.slice('/uploads/'.length));
  if (!file.startsWith(UPLOAD_DIR + path.sep)) return; // path traversal guard
  await unlink(file).catch(() => {}); // already gone is fine
}

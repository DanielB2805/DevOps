import { useEffect, useRef, useState } from 'react';
import { uploadRecipeImage } from '../services/uploads';

// Same limits as POST /uploads/recipe-image (docs/API.md)
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

function checkFile(file) {
  if (!PHOTO_TYPES.includes(file.type)) return 'Only JPG, PNG or WebP images are allowed';
  if (file.size > MAX_BYTES) return 'The photo must not be larger than 5 MB';
  return null;
}

// State of the cover photo in the recipe form (C-15)
export function useCoverPhoto() {
  const [photo, setPhoto] = useState(null); // { file, previewUrl }
  const [error, setError] = useState(null);
  const previewUrl = useRef(null);
  const uploaded = useRef(null); // { file, url } of the last finished upload

  const replacePreview = (url) => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = url;
  };

  // Free the preview when the user leaves the form
  useEffect(() => () => replacePreview(null), []);

  // A file that is not allowed keeps the photo that was chosen before
  const select = (file) => {
    const problem = checkFile(file);
    setError(problem);
    if (problem) return;
    const url = URL.createObjectURL(file);
    replacePreview(url);
    setPhoto({ file, previewUrl: url });
  };

  const remove = (message = null) => {
    replacePreview(null);
    setPhoto(null);
    setError(message);
  };

  // Uploads the photo and returns its URL, or null without a photo. A file that was uploaded
  // already (e.g. saving the recipe failed afterwards) is not uploaded again.
  const upload = async () => {
    if (!photo) return null;
    if (uploaded.current?.file !== photo.file) {
      uploaded.current = { file: photo.file, url: await uploadRecipeImage(photo.file) };
    }
    return uploaded.current.url;
  };

  return { photo, error, setError, select, remove, upload };
}

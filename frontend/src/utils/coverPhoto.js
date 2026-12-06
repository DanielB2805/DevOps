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
// `savedUrl`: the photo of a saved recipe (C-18). It is shown as it is and never uploaded again.
export function useCoverPhoto(savedUrl = null) {
  // { file, previewUrl }; file is null for the saved photo
  const [photo, setPhoto] = useState(savedUrl ? { file: null, previewUrl: savedUrl } : null);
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
    if (!photo.file) return photo.previewUrl; // the saved photo
    if (uploaded.current?.file !== photo.file) {
      uploaded.current = { file: photo.file, url: await uploadRecipeImage(photo.file) };
    }
    return uploaded.current.url;
  };

  // A chosen file that is no image is removed. The saved photo is kept even if it does not load
  // (e.g. a deleted file), because removing it here would delete it from the recipe on saving.
  const unreadable = () => {
    if (photo?.file) remove('This file could not be read as an image');
    else setError('The current photo could not be loaded. You can keep it or replace it.');
  };

  return { photo, error, setError, select, remove, upload, unreadable };
}

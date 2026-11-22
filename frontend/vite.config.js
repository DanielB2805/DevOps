import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const backend = new URL(env.VITE_API_URL ?? 'http://localhost:3000/api').origin;

  return {
    plugins: [react()],
    server: {
      // Locally uploaded images have relative URLs (/uploads/...) and are served by the backend.
      // In production they are full Cloudinary URLs, so this is only needed for `npm run dev`.
      proxy: { '/uploads': backend },
    },
  };
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base (`./`) ensures the built app works cleanly on GitHub Pages,
// Vercel, Netlify, or any static subpath without extra configuration.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});

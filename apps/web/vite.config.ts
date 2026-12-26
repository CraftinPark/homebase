import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser keeps saved data per address, so the port is fixed: another port would look empty.
const server = { port: 8000, strictPort: true };

export default defineConfig({ base: './', plugins: [react()], server, preview: server, define: { BUILT_AT: Date.now() } });

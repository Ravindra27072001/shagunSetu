import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on all interfaces; safe for LAN/ngrok tunnel to reach this port.
    host: true,
    port: 5173,
    strictPort: true,
    // Allow ngrok (and similar) hostnames — otherwise Vite blocks non-localhost Host headers.
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});

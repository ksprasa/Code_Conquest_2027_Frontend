import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server proxies /api/* to the backend stub (backend/ runs on :4000).
// Change VITE_API_URL in .env if the backend lives elsewhere in production.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Listen on all interfaces (not just 127.0.0.1) so other devices on the
    // LAN / Tailscale can open the dev server.
    host: true,
    proxy: {
      "/api": { target: "http://localhost:4000", changeOrigin: true },
    },
  },
  preview: { host: true },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy websocket traffic to backend so external devices only need port 5173.
      "/ws": {
        target: "ws://127.0.0.1:8080",
        ws: true,
        changeOrigin: false
      }
    }
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/shared/utils/testSetup.ts"
  }
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const laravel = "http://127.0.0.1:8000";

const laravelProxy = {
  "/api": {
    target: laravel,
    changeOrigin: true,
  },
  "/sanctum": {
    target: laravel,
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: laravelProxy,
  },
  preview: {
    port: 5173,
    proxy: laravelProxy,
  },
});

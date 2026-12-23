import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const BACKEND = process.env.VITE_BACKEND_URL ?? "http://localhost:5000"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Listen on all network interfaces so other devices on the LAN can open the app.
  // /api and /files go to the backend (backend/, port 5000), so the app and API share one origin.
  server: { host: true, port: 5173, proxy: { "/api": BACKEND, "/files": BACKEND } },
  preview: { host: true, port: 4173, proxy: { "/api": BACKEND, "/files": BACKEND } },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative asset URLs + hash routing: the build runs from any static path.
  base: "./",
  build: {
    // The editor chunk is large by nature and only loads with the day view.
    chunkSizeWarningLimit: 800,
  },
});

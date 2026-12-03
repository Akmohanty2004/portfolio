import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  preview: {
    allowedHosts: true,
  },
  build: {
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-vendor",
              test: /node_modules[\\/](three|@react-three)/,
            },
            {
              name: "motion-vendor",
              test: /node_modules[\\/](gsap|framer-motion|lenis)/,
            },
          ],
        },
      },
    },
  },
});

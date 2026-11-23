import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/analiza_sieci/",
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  build: {
    rollupOptions: {
      output: {
        // Wymuszenie unikalnych nazw plików dla cache busting
        entryFileNames: `assets/[name]-[hash].js`,
        chunkFileNames: `assets/[name]-[hash].js`,
        assetFileNames: `assets/[name]-[hash].[ext]`,
      },
    },
  },
  server: {
    proxy: {
      "/php": {
        target: "https://terminal.terminaleservice.pl",
        changeOrigin: true,
        secure: true,
      },
      "/all_emaile": {
        target: "https://terminal.terminaleservice.pl",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.js", "src/**/*.test.jsx"],
    setupFiles: ["./src/test/setup.js"],
  },
});

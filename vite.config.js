import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    minify: true,
    manifest: true,
    outDir: "build",
  },
  server: {
    // Never serve local CMS data or credentials through the legacy dev server.
    fs: {
      deny: [
        "*.pem",
        "*.crt",
        ".env",
        ".env.*",
        "**/.git/**",
        "**/.portfolio/**",
        "**/.wrangler/**",
        "**/.dev.vars*",
      ],
    },
    port: 3000,
    open: true,
  },
});

import { defineConfig } from "vite";
export default defineConfig({
  esbuild: { jsx: "automatic" },
  server: { fs: { deny: ["**/analysis/**", "**/.env*", "**/.git/**"] } },
});

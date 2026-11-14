import { defineConfig } from "vite";
export default defineConfig({
  publicDir: "public",
  esbuild: { jsx: "automatic" },
  build: { sourcemap: false },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});

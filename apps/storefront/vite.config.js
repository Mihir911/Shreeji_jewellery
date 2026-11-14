import { defineConfig } from "vite";
export default defineConfig({
  build: { sourcemap: false },
  esbuild: { jsx: "automatic" },
});

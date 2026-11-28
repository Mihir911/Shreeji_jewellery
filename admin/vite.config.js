import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiOrigin = env.VITE_API_ORIGIN || "http://127.0.0.1:4000";
  return {
    base: "/admin/",
    plugins: [react()],
    build: {
      outDir: fileURLToPath(new URL("../server/public/admin", import.meta.url)),
      emptyOutDir: true,
    },
    server: {
      proxy: {
        "/api": { target: apiOrigin, changeOrigin: true },
      },
    },
  };
});

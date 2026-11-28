import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const serverDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

export function loadEnvFiles() {
  dotenv.config({ path: path.join(serverDir, ".env"), quiet: true });
  dotenv.config({ path: path.resolve(serverDir, "../.env"), quiet: true });
}

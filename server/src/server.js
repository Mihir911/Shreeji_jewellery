import { loadEnvFiles } from "./config/env.js";
import { assertProductionConfig, readConfig } from "./config/index.js";
import { createApp } from "./app.js";
import { closeMongo, hasMongo } from "./infrastructure/mongo.js";

loadEnvFiles();
const config = readConfig();
assertProductionConfig(config);
const app = createApp(config);
const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`Shreeji server listening on ${config.origin}`);
  console.log(`MongoDB configured: ${hasMongo(config) ? "yes" : "no"}`);
  console.log(`Admin password configured: ${config.passwordHash ? "yes" : "no"}`);
  if (!hasMongo(config) && config.nodeEnv !== "production")
    console.warn("Read-only local preview mode: catalogue is served from the local preview snapshot.");
  if (!hasMongo(config)) console.warn("Admin catalogue writes will return 503 until MONGODB_URI is configured.");
  if (!config.passwordHash) console.warn("Admin login will return 503 until ADMIN_PASSWORD_HASH is configured.");
});

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(async (error) => {
    try {
      await closeMongo();
    } finally {
      process.exit(error ? 1 : 0);
    }
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

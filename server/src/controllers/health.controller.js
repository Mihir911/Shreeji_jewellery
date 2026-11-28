import { pingMongo } from "../infrastructure/mongo.js";

export function createHealthController(config, previewOnly) {
  return async function health(req, res) {
    res.json({
      ok: true,
      database: await pingMongo(config),
      preview: previewOnly,
    });
  };
}

import { pingMongo } from "../infrastructure/mongo.js";
import { sendProblem } from "../http/problem.js";
import { getRuntime } from "../runtime.js";

// @route   GET /api/health
// @desc    Check that the API process is alive
// @access  Public
export const health = (req, res) => {
  res.json({ ok: true, uptime: Math.round(process.uptime()) });
};

// @route   GET /api/readyz
// @desc    Check that the catalogue and admin configuration are ready
// @access  Public
export const readiness = async (req, res) => {
  const { config, previewOnly } = getRuntime(req);
  const database = previewOnly ? false : await pingMongo(config);
  const passwordConfigured = Boolean(config.passwordHash);
  const ready = previewOnly ? passwordConfigured : database;
  if (!ready)
    return sendProblem(
      res,
      503,
      "NOT_READY",
      previewOnly
        ? "Admin password is not configured."
        : "Catalogue database is unavailable.",
      req,
    );
  res.json({
    ok: true,
    database,
    preview: previewOnly,
    passwordConfigured,
  });
};

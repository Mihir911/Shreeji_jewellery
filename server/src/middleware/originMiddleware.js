import { sendProblem } from "../http/problem.js";
import { getRuntime } from "../runtime.js";

const originSets = new WeakMap();

function normalizedOrigin(value) {
  try {
    return new URL(String(value || "")).origin;
  } catch {
    return "";
  }
}

function allowedOrigins(config) {
  let origins = originSets.get(config);
  if (!origins) {
    origins = new Set(config.allowedOrigins.map(normalizedOrigin));
    originSets.set(config, origins);
  }
  return origins;
}

function originAllowed(config, req) {
  if (config.allowAnyOrigin) return true;
  const origin = normalizedOrigin(req.get("origin"));
  if (!origin) return false;
  return allowedOrigins(config).has(origin);
}

// @desc    Reject mutating API requests from unknown origins
// @access  Internal
export function originGate(req, res, next) {
  const { config } = getRuntime(req);
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !originAllowed(config, req))
    return sendProblem(
      res,
      403,
      "ORIGIN_NOT_PERMITTED",
      "Request origin is not permitted.",
      req,
    );
  next();
}

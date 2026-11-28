import { sendProblem } from "../http/problem.js";

function normalizedOrigin(value) {
  try {
    return new URL(String(value || "")).origin;
  } catch {
    return "";
  }
}

export function createOriginGate(config) {
  const configuredOrigins = new Set(config.allowedOrigins.map(normalizedOrigin));

  function originAllowed(req) {
    if (config.allowAnyOrigin) return true;
    const origin = normalizedOrigin(req.get("origin"));
    if (!origin) return false;
    if (configuredOrigins.has(origin)) return true;
    const requestHost = String(req.get("host") || "").toLowerCase();
    return Boolean(requestHost) && new URL(origin).host.toLowerCase() === requestHost;
  }

  return (req, res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !originAllowed(req))
      return sendProblem(
        res,
        403,
        "ORIGIN_NOT_PERMITTED",
        "Request origin is not permitted.",
        req,
      );
    next();
  };
}

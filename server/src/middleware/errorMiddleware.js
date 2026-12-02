import { sendProblem } from "../http/problem.js";
import { getRuntime } from "../runtime.js";

// @desc    Handle unmatched routes
// @access  Internal
export function notFoundHandler(req, res) {
  sendProblem(res, 404, "ROUTE_NOT_FOUND", "Unknown route.", req);
}

// @desc    Convert errors into sanitized problem responses
// @access  Internal
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const { logger } = getRuntime(req);
  const payloadTooLarge = error.status === 413 || error.type === "entity.too.large";
  const status = payloadTooLarge
    ? 413
    : error instanceof SyntaxError
      ? 400
      : Number(error.status) >= 400 && Number(error.status) < 500
        ? Number(error.status)
        : 500;
  const detail = payloadTooLarge
    ? "Request too large."
    : status === 400
      ? "Request could not be processed."
      : "Server error.";
  const code = payloadTooLarge
    ? "PAYLOAD_TOO_LARGE"
    : status === 400
      ? "BAD_REQUEST"
      : "SERVER_ERROR";
  if (status >= 500) {
    const entry = JSON.stringify({
      level: "error",
      requestId: res.locals?.requestId,
      method: req.method,
      path: req.path,
      status,
      code,
      error: error?.name || "Error",
      message: String(error?.message || "").slice(0, 300),
    });
    if (typeof logger.error === "function") logger.error(entry);
  }
  sendProblem(res, status, code, detail, req);
}

import { sendProblem } from "../http/problem.js";

export function notFoundHandler(req, res) {
  sendProblem(res, 404, "ROUTE_NOT_FOUND", "Unknown route.", req);
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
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
  sendProblem(res, status, code, detail, req);
}

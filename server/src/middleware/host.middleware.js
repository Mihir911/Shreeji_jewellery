import { sendProblem } from "../http/problem.js";

export function protectedHostPath(requestPath) {
  return (
    requestPath === "/admin" ||
    requestPath.startsWith("/admin/") ||
    ["/api/admin", "/api/login", "/api/logout", "/api/session"].some(
      (prefix) => requestPath === prefix || requestPath.startsWith(prefix + "/"),
    )
  );
}

export function createHostGate(config) {
  return (req, res, next) => {
    if (
      config.nodeEnv === "production" &&
      protectedHostPath(req.path) &&
      req.hostname !== config.originHostname
    )
      return sendProblem(res, 403, "HOST_NOT_ALLOWED", "Unknown admin host.", req);
    next();
  };
}

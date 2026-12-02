import { sendProblem } from "../http/problem.js";
import { getRuntime } from "../runtime.js";

// @desc    Check whether a path requires the configured admin host
// @access  Internal
export function protectedHostPath(requestPath) {
  return (
    requestPath === "/admin" ||
    requestPath.startsWith("/admin/") ||
    ["/api/admin", "/api/login", "/api/logout", "/api/session"].some(
      (prefix) => requestPath === prefix || requestPath.startsWith(prefix + "/"),
    )
  );
}

// @desc    Reject admin requests sent to an unknown production host
// @access  Internal
export function hostGate(req, res, next) {
  const { config } = getRuntime(req);
  if (
    config.nodeEnv === "production" &&
    protectedHostPath(req.path) &&
    req.hostname !== config.originHostname
  )
    return sendProblem(res, 403, "HOST_NOT_ALLOWED", "Unknown admin host.", req);
  next();
}

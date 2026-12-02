import { sendProblem } from "../http/problem.js";
import { sanitizeNext } from "../utils/sanitizeNext.js";
import { readAdminSession } from "../services/authService.js";
import { getRuntime } from "../runtime.js";

// @desc    Require an active admin session for API requests
// @access  Internal
export function requireAdmin(req, res, next) {
  const runtime = getRuntime(req);
  readAdminSession(runtime, req)
    .then((session) => {
      if (!session)
        return sendProblem(
          res,
          401,
          "UNAUTHENTICATED",
          "Authentication required.",
          req,
        );
      req.adminSession = session;
      next();
    })
    .catch(() =>
      sendProblem(
        res,
        503,
        "SESSION_STORE_UNAVAILABLE",
        "Session storage is unavailable.",
        req,
      ),
    );
}

// @desc    Redirect unauthenticated admin page requests to the login page
// @access  Internal
export async function adminPageGuard(req, res, next) {
  if (req.path === "/login" || req.path.startsWith("/brand/")) return next();
  const runtime = getRuntime(req);
  try {
    const session = await readAdminSession(runtime, req);
    if (!session) {
      const target = req.originalUrl || req.url || "/admin/";
      return res.redirect(
        "/admin/login?next=" + encodeURIComponent(sanitizeNext(target)),
      );
    }
    req.adminSession = session;
    next();
  } catch {
    if (!res.headersSent)
      sendProblem(
        res,
        503,
        "SESSION_STORE_UNAVAILABLE",
        "Session storage is unavailable.",
        req,
      );
  }
}

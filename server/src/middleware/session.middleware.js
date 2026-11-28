import { sendProblem } from "../http/problem.js";
import { sanitizeNext } from "../utils/sanitize-next.js";

export function createRequireAdmin(auth) {
  return (req, res, next) => {
    auth
      .readSession(req)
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
  };
}

export function createAdminPageGuard(auth) {
  return async (req, res, next) => {
    if (req.path === "/login" || req.path.startsWith("/brand/"))
      return next();
    try {
      const session = await auth.readSession(req);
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
  };
}

import express from "express";
import { rateLimit } from "express-rate-limit";
import { sendProblem } from "../http/problem.js";
import { asyncRoute } from "../middleware/async.middleware.js";

export function createApiRouter({
  authController,
  catalogueController,
  configController,
  healthController,
  requireAdmin,
}) {
  const router = express.Router();

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    handler: (req, res) =>
      sendProblem(
        res,
        429,
        "RATE_LIMITED",
        "Too many attempts. Please wait 15 minutes.",
        req,
      ),
  });

  router.get("/health", asyncRoute(healthController));
  router.get("/catalogue", asyncRoute(catalogueController.publicCatalogue));
  router.get("/public-config", configController.publicConfig);
  router.post("/login", loginLimiter, asyncRoute(authController.login));
  router.post("/logout", asyncRoute(authController.logout));
  router.get("/session", asyncRoute(authController.session));
  router.get(
    "/admin/catalogue",
    requireAdmin,
    asyncRoute(catalogueController.adminCatalogue),
  );
  router.get("/admin/config", requireAdmin, configController.adminConfig);
  router.post(
    "/admin/validate",
    requireAdmin,
    asyncRoute(catalogueController.validate),
  );
  router.post(
    "/admin/catalogue",
    requireAdmin,
    asyncRoute(catalogueController.replace),
  );

  return router;
}

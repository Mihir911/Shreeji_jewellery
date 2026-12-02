import express from "express";
import { rateLimit } from "express-rate-limit";
import { sendProblem } from "../http/problem.js";
import { asyncRoute } from "../middleware/asyncMiddleware.js";
import { requireAdmin } from "../middleware/sessionMiddleware.js";
import { login, logout, session } from "../controllers/authController.js";
import {
  adminCatalogue,
  publicCatalogue,
  replace,
  validate,
} from "../controllers/catalogueController.js";
import {
  adminConfig,
  publicConfig,
} from "../controllers/configController.js";
import { health, readiness } from "../controllers/healthController.js";

const router = express.Router();

const loginLimiters = new WeakMap();

function loginLimiter(req, res, next) {
  let limiter = loginLimiters.get(req.app);
  if (!limiter) {
    limiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 10,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      validate: { creationStack: false, xForwardedForHeader: false },
      handler: (request, response) =>
        sendProblem(
          response,
          429,
          "RATE_LIMITED",
          "Too many attempts. Please wait 15 minutes.",
          request,
        ),
    });
    loginLimiters.set(req.app, limiter);
  }
  return limiter(req, res, next);
}

router.get("/health", asyncRoute(health));
router.get("/readyz", asyncRoute(readiness));
router.get("/catalogue", asyncRoute(publicCatalogue));
router.get("/public-config", publicConfig);
router.post("/login", loginLimiter, asyncRoute(login));
router.post("/logout", asyncRoute(logout));
router.get("/session", asyncRoute(session));
router.get("/admin/catalogue", requireAdmin, asyncRoute(adminCatalogue));
router.get("/admin/config", requireAdmin, adminConfig);
router.post("/admin/validate", requireAdmin, asyncRoute(validate));
router.post("/admin/catalogue", requireAdmin, asyncRoute(replace));

export default router;

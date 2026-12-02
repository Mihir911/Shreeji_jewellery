import express from "express";
import { asyncRoute } from "../middleware/asyncMiddleware.js";
import { storefront } from "../controllers/siteController.js";

export function createWebRouter(clientDir, config) {
  const router = express.Router();
  router.use(
    express.static(clientDir, {
      index: false,
      maxAge: config.nodeEnv === "production" ? "1h" : 0,
    }),
  );
  router.get("*", asyncRoute(storefront));
  return router;
}

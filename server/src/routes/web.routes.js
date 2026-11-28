import express from "express";
import { asyncRoute } from "../middleware/async.middleware.js";

export function createWebRouter(siteController, clientDir, config) {
  const router = express.Router();
  router.use(
    express.static(clientDir, {
      index: false,
      maxAge: config.nodeEnv === "production" ? "1h" : 0,
    }),
  );
  router.get("*", asyncRoute(siteController.storefront));
  return router;
}

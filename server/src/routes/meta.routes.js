import express from "express";
import { asyncRoute } from "../middleware/async.middleware.js";

export function createMetaRouter(siteController) {
  const router = express.Router();
  router.get("/robots.txt", siteController.robots);
  router.get("/sitemap.xml", asyncRoute(siteController.sitemap));
  return router;
}

import express from "express";
import { asyncRoute } from "../middleware/asyncMiddleware.js";
import { robots, sitemap } from "../controllers/siteController.js";

const router = express.Router();
router.get("/robots.txt", robots);
router.get("/sitemap.xml", asyncRoute(sitemap));

export default router;

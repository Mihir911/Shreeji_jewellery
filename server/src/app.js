import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { getDb } from "./infrastructure/mongo.js";
import { createAuth } from "./services/auth.service.js";
import { createCatalogueService } from "./services/catalogue.service.js";
import { createSessionModel } from "./models/session.model.js";
import { createCatalogueModel } from "./models/catalogue.model.js";
import { createAuthController } from "./controllers/auth.controller.js";
import { createCatalogueController } from "./controllers/catalogue.controller.js";
import { createConfigController } from "./controllers/config.controller.js";
import { createAdminController } from "./controllers/admin.controller.js";
import { createHealthController } from "./controllers/health.controller.js";
import { createSiteController } from "./controllers/site.controller.js";
import { createAdminRouter } from "./routes/admin.routes.js";
import { createApiRouter } from "./routes/api.routes.js";
import { createMetaRouter } from "./routes/meta.routes.js";
import { createWebRouter } from "./routes/web.routes.js";
import { createAdminPageGuard, createRequireAdmin } from "./middleware/session.middleware.js";
import { createHostGate } from "./middleware/host.middleware.js";
import { createOriginGate } from "./middleware/origin.middleware.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp(config, options = {}) {
  const app = express();
  const clientDir = options.clientDir || path.resolve(here, "../public/client");
  const adminDir = options.adminDir || path.resolve(here, "../public/admin");
  const adminPublicDir =
    options.adminPublicDir || path.resolve(here, "../../admin/public");
  const db = options.getDb || (() => getDb(config));
  const previewOnly = options.previewOnly ?? config.previewOnly;

  const sessionModel = createSessionModel(db);
  const catalogueModel = createCatalogueModel(db);
  const auth = createAuth(config, sessionModel);
  const catalogue = createCatalogueService(catalogueModel, {
    previewOnly,
    cloudName: config.cloudName,
  });

  const authController = createAuthController(auth, config);
  const catalogueController = createCatalogueController(catalogue);
  const configController = createConfigController(config);
  const adminController = createAdminController(authController, adminDir);
  const healthController = createHealthController(config, previewOnly);
  const siteController = createSiteController(config, catalogue, clientDir);
  const requireAdmin = createRequireAdmin(auth);
  const adminPageGuard = createAdminPageGuard(auth);

  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
          connectSrc: ["'self'", "https://api.cloudinary.com"],
          fontSrc: ["'self'"],
        },
      },
    }),
  );
  app.use((req, res, next) => {
    res.set("Referrer-Policy", "no-referrer");
    if (req.path.startsWith("/admin")) res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: false, limit: "16kb" }));
  app.use(cookieParser());
  app.use(createHostGate(config));
  app.use("/api", createOriginGate(config));

  app.use(
    "/api",
    createApiRouter({
      authController,
      catalogueController,
      configController,
      healthController,
      requireAdmin,
    }),
  );
  app.use(createMetaRouter(siteController));
  app.use(
    "/admin",
    createAdminRouter(adminController, adminDir, adminPublicDir, adminPageGuard),
  );
  app.use(createWebRouter(siteController, clientDir, config));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

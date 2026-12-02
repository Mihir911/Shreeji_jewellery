import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { getDb } from "./infrastructure/mongo.js";
import { createAdminRouter } from "./routes/adminRoutes.js";
import apiRouter from "./routes/apiRoutes.js";
import metaRouter from "./routes/metaRoutes.js";
import { createWebRouter } from "./routes/webRoutes.js";
import { hostGate } from "./middleware/hostMiddleware.js";
import { originGate } from "./middleware/originMiddleware.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp(config, options = {}) {
  const app = express();
  const clientDir = options.clientDir || path.resolve(here, "../public/client");
  const adminDir = options.adminDir || path.resolve(here, "../public/admin");
  const adminPublicDir =
    options.adminPublicDir || path.resolve(here, "../../admin/public");
  const db = options.getDb || (() => getDb(config));
  const previewOnly = options.previewOnly ?? config.previewOnly;
  const logger = options.logger || console;

  app.locals.runtime = {
    config,
    logger,
    getDb: db,
    previewOnly,
    previewFile: options.previewFile,
    clientDir,
    adminDir,
  };

  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use((req, res, next) => {
    const requestId = crypto.randomUUID();
    res.locals.requestId = requestId;
    res.set("X-Request-Id", requestId);
    next();
  });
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
          upgradeInsecureRequests: config.nodeEnv === "production" ? [] : null,
        },
      },
    }),
  );
  app.use((req, res, next) => {
    res.set("Referrer-Policy", "no-referrer");
    if (req.path.startsWith("/admin")) {
      res.set("Cache-Control", "no-store");
      res.set("X-Robots-Tag", "noindex, nofollow");
    }
    if (req.path.startsWith("/api")) {
      res.set("Cache-Control", "no-store");
      res.set("Vary", "Cookie, Origin");
    }
    next();
  });
  app.use(cookieParser());
  app.use(hostGate);
  app.use("/api", originGate);
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: false, limit: "16kb" }));

  app.use("/api", apiRouter);
  app.use(metaRouter);
  app.use(
    "/admin",
    createAdminRouter(adminDir, adminPublicDir),
  );
  app.use(createWebRouter(clientDir, config));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

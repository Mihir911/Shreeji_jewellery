import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { createAuth, sanitizeNext } from "./auth.js";
import { getDb, hasMongo, pingMongo } from "./mongo.js";
import {
  readCatalog,
  readPreviewCatalog,
  validateCatalogInput,
  publicCatalog,
  replaceCatalogue,
} from "./catalog.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const escapeXml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

const storefrontPaths = new Set([
  "/",
  "/shop/",
  "/collections/",
  "/about/",
  "/contact/",
  "/wishlist/",
  "/enquiry/",
]);

function createCsrf(secret) {
  function create() {
    const expires = Date.now() + 10 * 60 * 1000;
    const nonce = crypto.randomBytes(16).toString("hex");
    const payload = `${expires}.${nonce}`;
    const signature = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest("hex");
    return `${payload}.${signature}`;
  }

  function valid(value) {
    const parts = String(value || "").split(".");
    if (parts.length !== 3) return false;
    const [expires, nonce, signature] = parts;
    if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
    if (!/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(signature))
      return false;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${expires}.${nonce}`)
      .digest("hex");
    const supplied = Buffer.from(signature, "hex");
    const calculated = Buffer.from(expected, "hex");
    return (
      supplied.length === calculated.length &&
      crypto.timingSafeEqual(supplied, calculated)
    );
  }

  return { create, valid };
}

export function loginPage(next = "/admin/", error = "", csrfToken = "") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#0d0a07">
<link rel="icon" href="/admin/brand/shreeji-logo-light.png">
<link rel="stylesheet" href="/admin/login.css">
<title>Shreeji Jewellers Admin Dashboard</title>
</head>
<body>
<div class="login">
<div class="loginbox">
<div class="brand">
<img class="brand-mark" src="/admin/brand/shreeji-logo-light.png" alt="Shreeji Jewellers logo">
<img class="brand-wordmark" src="/admin/brand/shreeji-text-light.png" alt="Shreeji Jewellers">
</div>
<h1>Admin Dashboard</h1>
<p class="muted">Separate from the customer website.</p>
${error ? `<div class="error">${escapeXml(error)}</div>` : ""}
<form method="post" action="/admin/login">
<input type="hidden" name="next" value="${escapeXml(next)}">
<input type="hidden" name="csrf" value="${escapeXml(csrfToken)}">
<input name="password" type="password" placeholder="Password" required autofocus autocomplete="current-password" spellcheck="false" aria-label="Administrator password">
<button class="btn full" type="submit">Open Dashboard</button>
</form>
<small class="muted foot">Private · authorised owner only</small>
</div>
</div>
</body>
</html>`;
}

function route(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function protectedHostPath(requestPath) {
  return (
    requestPath === "/admin" ||
    requestPath.startsWith("/admin/") ||
    ["/api/admin", "/api/login", "/api/logout", "/api/session"].some(
      (prefix) => requestPath === prefix || requestPath.startsWith(prefix + "/"),
    )
  );
}

function dynamicStorefrontPath(requestPath, catalog) {
  const match = requestPath.match(/^\/(products|categories|collections)\/([a-z0-9-]+)\/$/);
  if (!match) return false;
  const [, kind, slug] = match;
  const entries =
    kind === "products"
      ? catalog.products
      : kind === "categories"
        ? catalog.categories
        : catalog.collections;
  return entries.some((entry) => entry.slug === slug || entry.id === slug);
}

function sitemapXml(siteUrl, catalog) {
  const paths = [
    "/",
    "/shop/",
    "/collections/",
    "/about/",
    "/contact/",
    ...catalog.products.map((item) => `/products/${item.slug}/`),
    ...catalog.categories.map((item) => `/categories/${item.slug}/`),
    ...catalog.collections.map((item) => `/collections/${item.slug}/`),
  ];
  const entries = [...new Set(paths)]
    .map((entry) => `<url><loc>${escapeXml(siteUrl + entry)}</loc></url>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>\n`;
}

function storefrontMeta(requestPath, siteUrl, catalog) {
  const meta = {
    title: "Shreeji Jewellers — Fine Jewellery",
    description:
      "Shreeji Jewellers — discover fine jewellery, save favourites and enquire on WhatsApp.",
    image: `${siteUrl}/brand/shreeji-logo.png`,
    canonical: `${siteUrl}${requestPath}`,
  };
  const match = requestPath.match(/^\/(products|categories|collections)\/([a-z0-9-]+)\/$/);
  if (match) {
    const [, kind, slug] = match;
    const entries =
      kind === "products"
        ? catalog.products
        : kind === "categories"
          ? catalog.categories
          : catalog.collections;
    const entry = entries.find((item) => item.slug === slug || item.id === slug);
    if (entry) {
      meta.title = entry.seo?.title || `${entry.name} — Shreeji Jewellers`;
      meta.description =
        entry.seo?.description ||
        String(entry.description || entry.name).replace(/<[^>]+>/g, " ").slice(0, 180);
      meta.image = entry.images?.[0]?.url || entry.image?.url || meta.image;
    }
  } else if (requestPath === "/shop/") {
    meta.title = "Shop all jewellery — Shreeji Jewellers";
    meta.description = "Browse rings, necklaces, bangles, earrings and pendants.";
  } else if (requestPath === "/collections/") {
    meta.title = "Collections — Shreeji Jewellers";
    meta.description = "Explore signature collections from Shreeji Jewellers.";
  } else if (requestPath === "/about/") {
    meta.title = "Our story — Shreeji Jewellers";
    meta.description = "Learn about the craft and values behind Shreeji Jewellers.";
  } else if (requestPath === "/contact/") {
    meta.title = "Contact — Shreeji Jewellers";
    meta.description = "Visit, call or message Shreeji Jewellers to discuss a piece.";
  }
  return meta;
}

function renderStorefrontHtml(rawHtml, meta) {
  const html = rawHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeXml(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeXml(meta.description)}">`,
    );
  const tags = [
    `<link rel="canonical" href="${escapeXml(meta.canonical)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${escapeXml(meta.canonical)}">`,
    `<meta property="og:title" content="${escapeXml(meta.title)}">`,
    `<meta property="og:description" content="${escapeXml(meta.description)}">`,
    `<meta property="og:image" content="${escapeXml(meta.image)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("");
  return html.replace("</head>", `${tags}</head>`);
}

export function createApp(config, options = {}) {
  const app = express();
  const clientDir =
    options.clientDir || path.resolve(here, "../public/client");
  const adminDir = options.adminDir || path.resolve(here, "../public/admin");
  const adminPublicDir =
    options.adminPublicDir || path.resolve(here, "../../admin/public");
  const db = options.getDb || (() => getDb(config));
  const auth = createAuth(config, db);
  const csrf = createCsrf(crypto.randomBytes(32));
  const previewOnly =
    options.previewOnly ??
    (config.previewFromSnapshot && !hasMongo(config) && config.nodeEnv !== "production");

  async function loadPublicCatalog() {
    const raw = previewOnly
      ? await readPreviewCatalog()
      : await readCatalog(await db());
    const catalog = previewOnly
      ? validateCatalogInput(raw, config.cloudName)
      : raw;
    return publicCatalog(catalog);
  }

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

  app.use((req, res, next) => {
    if (
      config.nodeEnv === "production" &&
      protectedHostPath(req.path) &&
      req.hostname !== config.originHostname
    )
      return res.status(403).send("Unknown admin host.");
    next();
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    message: { error: "Too many attempts. Please wait 15 minutes." },
  });

  function normalizedOrigin(value) {
    try {
      return new URL(String(value || "")).origin;
    } catch {
      return "";
    }
  }

  const configuredOrigins = new Set(config.allowedOrigins.map(normalizedOrigin));

  function originAllowed(req) {
    if (config.allowAnyOrigin) return true;
    const origin = normalizedOrigin(req.get("origin"));
    if (!origin) return false;
    if (configuredOrigins.has(origin)) return true;
    const requestOrigin = normalizedOrigin(`${req.protocol}://${req.get("host") || ""}`);
    return Boolean(requestOrigin) && origin === requestOrigin;
  }

  app.use("/api", (req, res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !originAllowed(req))
      return res.status(403).json({ error: "Request origin is not permitted." });
    next();
  });

  app.get(
    "/api/health",
    route(async (req, res) => {
      res.json({
        ok: true,
        database: await pingMongo(config),
        preview: previewOnly,
      });
    }),
  );

  app.get("/api/public-config", (req, res) => {
    res.json({
      siteUrl: config.siteUrl,
      whatsapp: config.whatsapp,
      cloudName: config.cloudName,
    });
  });

  app.get(
    "/api/catalogue",
    route(async (req, res) => {
      try {
        res.json(await loadPublicCatalog());
      } catch {
        res.status(503).json({ error: "Catalogue service is unavailable." });
      }
    }),
  );

  app.post(
    "/api/login",
    loginLimiter,
    route(async (req, res) => {
      const password = req.body?.password;
      if (typeof password !== "string" || !password || password.length > 128)
        return res.status(400).json({ error: "Enter a valid password." });
      const result = await auth.login(password);
      if (!result.ok)
        return res.status(result.status).json({ error: result.error });
      auth.setCookie(res, result.token);
      res.json({ ok: true });
    }),
  );

  app.post(
    "/api/logout",
    route(async (req, res) => {
      await auth.logout(req);
      auth.clearCookie(res);
      res.json({ ok: true });
    }),
  );

  app.get(
    "/api/session",
    route(async (req, res) => {
      try {
        res.json({ authenticated: Boolean(await auth.readSession(req)) });
      } catch {
        res.status(503).json({ error: "Session storage is unavailable." });
      }
    }),
  );

  app.get(
    "/api/admin/catalogue",
    auth.requireAdmin,
    route(async (req, res) => {
      try {
        res.json(await readCatalog(await db()));
      } catch {
        res.status(503).json({ error: "Catalogue service is unavailable." });
      }
    }),
  );

  app.get("/api/admin/config", auth.requireAdmin, (req, res) => {
    res.json({
      siteUrl: config.siteUrl,
      whatsapp: config.whatsapp,
      cloudName: config.cloudName,
      uploadPreset: config.uploadPreset,
    });
  });

  app.post(
    "/api/admin/validate",
    auth.requireAdmin,
    route(async (req, res) => {
      try {
        const catalog = validateCatalogInput(req.body, config.cloudName);
        res.json({
          ok: true,
          counts: {
            products: catalog.products.length,
            categories: catalog.categories.length,
            collections: catalog.collections.length,
            banners: catalog.homepage.banners.length,
            reviews: catalog.homepage.reviews.length,
          },
        });
      } catch (error) {
        res.status(422).json({ error: error.message || "Catalogue validation failed." });
      }
    }),
  );

  app.post(
    "/api/admin/catalogue",
    auth.requireAdmin,
    route(async (req, res) => {
      let catalog;
      try {
        catalog = validateCatalogInput(req.body, config.cloudName);
      } catch (error) {
        return res
          .status(422)
          .json({ error: error.message || "Catalogue validation failed." });
      }
      try {
        await replaceCatalogue(await db(), catalog);
        res.json({ ok: true });
      } catch {
        res.status(503).json({ error: "Catalogue service is unavailable." });
      }
    }),
  );

  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Unknown API route." });
  });

  app.get("/robots.txt", (req, res) => {
    res
      .type("text/plain")
      .send(`User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
  });

  app.get(
    "/sitemap.xml",
    route(async (req, res) => {
      try {
        res.type("application/xml").send(sitemapXml(config.siteUrl, await loadPublicCatalog()));
      } catch {
        res.status(503).send("Sitemap is unavailable.");
      }
    }),
  );

  app.use(
    "/admin",
    express.static(adminPublicDir, {
      index: false,
      dotfiles: "deny",
      fallthrough: true,
    }),
  );

  app.get(
    "/admin/login",
    route(async (req, res) => {
      try {
        if (await auth.readSession(req)) return res.redirect("/admin/");
      } catch {
        return res.status(503).send("Session storage is unavailable.");
      }
      res.set("Cache-Control", "no-store");
      res.type("html").send(
        loginPage(sanitizeNext(req.query.next || "/admin/"), "", csrf.create()),
      );
    }),
  );

  app.post(
    "/admin/login",
    loginLimiter,
    route(async (req, res) => {
      const next = sanitizeNext(req.body?.next);
      const origin = String(req.get("origin") || "");
      if (
        origin
          ? !originAllowed(req)
          : !csrf.valid(req.body?.csrf)
      )
        return res
          .status(403)
          .type("html")
          .send(
            loginPage(
              next,
              "Request origin is not permitted.",
              csrf.create(),
            ),
          );
      const result = await auth.login(req.body?.password);
      if (!result.ok) {
        res.set("Cache-Control", "no-store");
        return res
          .status(result.status)
          .type("html")
          .send(loginPage(next, result.error, csrf.create()));
      }
      auth.setCookie(res, result.token);
      res.redirect(next);
    }),
  );

  app.post("/admin/logout", (req, res) => {
    if (!originAllowed(req))
      return res.status(403).type("html").send(loginPage("/admin/", "Request origin is not permitted."));
    auth.clearCookie(res);
    res.redirect("/admin/login");
  });

  app.get(
    "/admin/logout",
    route(async (req, res) => {
      await auth.logout(req);
      auth.clearCookie(res);
      res.redirect("/admin/login");
    }),
  );

  app.use(
    "/admin",
    route(async (req, res, next) => {
      if (
        req.path === "/login" ||
        req.path === "/login.css" ||
        req.path.startsWith("/brand/")
      )
        return next();
      try {
        await auth.requirePage(req, res, next);
      } catch {
        if (!res.headersSent) res.status(503).send("Session storage is unavailable.");
      }
    }),
  );

  const noStore = (res) => res.set("Cache-Control", "no-store");
  app.use(
    "/admin",
    express.static(adminDir, {
      index: false,
      dotfiles: "deny",
      fallthrough: true,
      setHeaders: noStore,
    }),
  );

  app.get(/^\/admin(?:\/.*)?$/, (req, res) => {
    const index = path.join(adminDir, "index.html");
    if (!fs.existsSync(index))
      return res.status(503).send("Admin build is missing.");
    res.sendFile(index);
  });

  app.use(
    express.static(clientDir, {
      index: false,
      maxAge: config.nodeEnv === "production" ? "1h" : 0,
    }),
  );

  const sendNotFound = (res) => {
    const file = path.join(clientDir, "404.html");
    if (!fs.existsSync(file)) return res.status(503).send("Storefront build is missing.");
    res.status(404).sendFile(file, (error) => {
      if (error && !res.headersSent) res.status(503).send("Storefront build is missing.");
    });
  };

  app.get(
    "*",
    route(async (req, res) => {
      if (req.path.startsWith("/api"))
        return res.status(404).json({ error: "Unknown API route." });
      if (path.extname(req.path)) return sendNotFound(res);

      let catalog;
      try {
        catalog = await loadPublicCatalog();
      } catch {
        return res.status(503).send("Storefront catalogue is unavailable.");
      }
      if (
        req.path !== "/" &&
        !req.path.endsWith("/") &&
        (storefrontPaths.has(req.path + "/") ||
          dynamicStorefrontPath(req.path + "/", catalog))
      )
        return res.redirect(301, req.path + "/");
      if (
        !storefrontPaths.has(req.path) &&
        !dynamicStorefrontPath(req.path, catalog)
      )
        return sendNotFound(res);

      const index = path.join(clientDir, "index.html");
      if (!fs.existsSync(index))
        return res.status(503).send("Storefront build is missing.");
      const html = await fs.promises.readFile(index, "utf8");
      res
        .type("html")
        .send(
          renderStorefrontHtml(
            html,
            storefrontMeta(req.path, config.siteUrl, catalog),
          ),
        );
    }),
  );

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status === 413 || error.type === "entity.too.large" ? 413 : 400;
    const badRequest = error instanceof SyntaxError || status === 400;
    const finalStatus = badRequest ? status : 500;
    res.status(finalStatus).json({
      error:
        finalStatus === 413
          ? "Request too large."
          : finalStatus === 400
            ? "Request could not be processed."
            : "Server error.",
    });
  });

  return app;
}

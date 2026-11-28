import fs from "node:fs";
import path from "node:path";
import { sendProblem } from "../http/problem.js";
import {
  dynamicStorefrontPath,
  renderStorefrontHtml,
  sitemapXml,
  storefrontMeta,
  storefrontPaths,
} from "../services/site.service.js";

export function createSiteController(config, catalogue, clientDir) {
  function robots(req, res) {
    res
      .type("text/plain")
      .send(`User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
  }

  async function sitemap(req, res) {
    try {
      res
        .type("application/xml")
        .send(sitemapXml(config.siteUrl, await catalogue.loadPublic()));
    } catch {
      sendProblem(res, 503, "SITEMAP_UNAVAILABLE", "Sitemap is unavailable.", req);
    }
  }

  function sendNotFound(req, res) {
    const file = path.join(clientDir, "404.html");
    if (!fs.existsSync(file))
      return sendProblem(
        res,
        503,
        "STOREFRONT_BUILD_MISSING",
        "Storefront build is missing.",
        req,
      );
    res.status(404).sendFile(file, (error) => {
      if (error && !res.headersSent)
        sendProblem(
          res,
          503,
          "STOREFRONT_BUILD_MISSING",
          "Storefront build is missing.",
          req,
        );
    });
  }

  async function storefront(req, res) {
    if (req.path.startsWith("/api"))
      return sendProblem(res, 404, "ROUTE_NOT_FOUND", "Unknown API route.", req);
    if (path.extname(req.path)) return sendNotFound(req, res);

    let catalog;
    let catalogueFailed = false;
    try {
      catalog = await catalogue.loadPublic();
    } catch {
      catalogueFailed = true;
      catalog = {
        products: [],
        categories: [],
        collections: [],
        homepage: {
          banners: [],
          editorial: { title: "", description: "", image: null },
          reviews: [],
        },
      };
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
      return sendNotFound(req, res);

    const index = path.join(clientDir, "index.html");
    if (!fs.existsSync(index))
      return sendProblem(
        res,
        503,
        "STOREFRONT_BUILD_MISSING",
        "Storefront build is missing.",
        req,
      );
    const html = await fs.promises.readFile(index, "utf8");
    res
      .status(catalogueFailed ? 503 : 200)
      .type("html")
      .send(
        renderStorefrontHtml(
          html,
          storefrontMeta(req.path, config.siteUrl, catalog),
        ),
      );
  }

  return { robots, sitemap, storefront };
}

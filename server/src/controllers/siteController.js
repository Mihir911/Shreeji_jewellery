import fs from "node:fs";
import path from "node:path";
import { sendProblem } from "../http/problem.js";
import {
  renderStorefrontHtml,
  resolveDynamicStorefrontPath,
  sitemapXml,
  storefrontMeta,
  storefrontPaths,
} from "../services/siteService.js";
import { loadPublicCatalogue } from "../services/catalogueService.js";
import { getRuntime } from "../runtime.js";

function sendNotFound(req, res, clientDir) {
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

// @route   GET /robots.txt
// @desc    Get crawler rules for the storefront
// @access  Public
export const robots = (req, res) => {
  const { config } = getRuntime(req);
  res
    .type("text/plain")
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /wishlist/\nDisallow: /enquiry/\nSitemap: ${config.siteUrl}/sitemap.xml\n`,
    );
};

// @route   GET /sitemap.xml
// @desc    Get the published storefront sitemap
// @access  Public
export const sitemap = async (req, res) => {
  const runtime = getRuntime(req);
  try {
    res
      .type("application/xml")
      .send(sitemapXml(runtime.config.siteUrl, await loadPublicCatalogue(runtime)));
  } catch {
    sendProblem(res, 503, "SITEMAP_UNAVAILABLE", "Sitemap is unavailable.", req);
  }
};

// @route   GET / and storefront page routes
// @desc    Serve the storefront shell with route-specific metadata
// @access  Public
export const storefront = async (req, res) => {
  const runtime = getRuntime(req);
  const { config, clientDir } = runtime;
  if (req.path.startsWith("/api"))
    return sendProblem(res, 404, "ROUTE_NOT_FOUND", "Unknown API route.", req);
  if (path.extname(req.path)) return sendNotFound(req, res, clientDir);

  const canonicalPath = req.path.endsWith("/")
    ? req.path
    : req.path + "/";
  if (
    req.path !== "/" &&
    !req.path.endsWith("/") &&
    storefrontPaths.has(canonicalPath)
  )
    return res.redirect(301, canonicalPath);

  let catalog;
  let catalogueFailed = false;
  try {
    catalog = await loadPublicCatalogue(runtime);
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

  const dynamic = resolveDynamicStorefrontPath(canonicalPath, catalog);
  if (dynamic && dynamic.value !== dynamic.entry.slug)
    return res.redirect(
      301,
      `/${dynamic.kind}/${dynamic.entry.slug}/`,
    );
  if (req.path !== "/" && !req.path.endsWith("/") && dynamic)
    return res.redirect(301, canonicalPath);
  if (!storefrontPaths.has(req.path) && !dynamic)
    return sendNotFound(req, res, clientDir);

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
  if (req.path === "/wishlist/" || req.path === "/enquiry/")
    res.set("X-Robots-Tag", "noindex, nofollow");
  res
    .status(catalogueFailed ? 503 : 200)
    .type("html")
    .send(
      renderStorefrontHtml(
        html,
        storefrontMeta(req.path, config.siteUrl, catalog),
      ),
    );
};

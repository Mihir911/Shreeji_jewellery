import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import React from "react";
import { renderToString } from "react-dom/server";
import { prepare, root } from "./prepare.mjs";
import { validSite } from "../src/utils/enquiry.js";
const { catalog, env, privateCatalog } = await prepare();
if (!validSite(env.VITE_SITE_URL))
  throw Error("Set VITE_SITE_URL to the production HTTPS origin.");
if (!/^[1-9]\d{7,14}$/.test(env.VITE_WHATSAPP_NUMBER || ""))
  throw Error(
    "Set VITE_WHATSAPP_NUMBER to the verified international business number.",
  );
await build({ root });
await build({
  root,
  build: {
    ssr: "src/App.jsx",
    outDir: ".generated/server",
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "App.mjs" } },
  },
});
const { default: App } = await import(
  pathToFileURL(path.join(root, ".generated/server/App.mjs")).href
);
const shell = await fs.readFile(path.join(root, "dist/index.html"), "utf8");
const routes = [
  "/",
  "/shop/",
  "/collections/",
  "/about/",
  "/contact/",
  "/wishlist/",
  "/enquiry/",
  "/404/",
  ...catalog.products.map((p) => "/products/" + p.slug + "/"),
  ...catalog.categories.map((c) => "/categories/" + c.slug + "/"),
  ...catalog.collections.map((c) => "/collections/" + c.slug + "/"),
];
const esc = (s) =>
  String(s).replace(
    /[<>&"']/g,
    (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
for (const route of routes) {
  const p = catalog.products.find((p) => route === "/products/" + p.slug + "/");
  const title =
    p?.seo.title ||
    p?.name ||
    {
      "/": "Shreeji Jewellers — Jewellery discovery",
      "/shop/": "Shop jewellery",
      "/404/": "Page not found",
    }[route] ||
    route.split("/").filter(Boolean).join(" • ");
  const desc =
    p?.seo.description ||
    p?.description ||
    "Discover Shreeji Jewellers jewellery and enquire directly through WhatsApp.";
  const url = new URL(route, env.VITE_SITE_URL).href;
  const data = p
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        description: p.description,
        sku: p.sku,
        image: p.images.map((i) => i.url),
      }
    : null;
  const meta = `<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:type" content="${p ? "product" : "website"}">${p ? '<meta property="og:image" content="' + esc(p.images[0].url) + '">' : ""}${["/wishlist/", "/enquiry/", "/404/"].includes(route) ? '<meta name="robots" content="noindex">' : ""}${data ? '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, "\\u003c") + "</script>" : ""}`;
  const html = shell
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)} | Shreeji Jewellers</title>`)
    .replace("</head>", meta + "</head>")
    .replace(
      '<div id="root"></div>',
      '<div id="root">' +
        renderToString(
          React.createElement(App, {
            catalog,
            path: route,
            site: env.VITE_SITE_URL,
            number: env.VITE_WHATSAPP_NUMBER,
          }),
        ) +
        "</div>",
    );
  const target =
    route === "/404/"
      ? path.join(root, "dist/404.html")
      : path.join(root, "dist", route, "index.html");
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, html);
}
await fs.writeFile(
  path.join(root, "dist/sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    routes
      .filter((r) => !["/wishlist/", "/enquiry/", "/404/"].includes(r))
      .map(
        (r) =>
          "<url><loc>" +
          esc(new URL(r, env.VITE_SITE_URL).href) +
          "</loc></url>",
      )
      .join("") +
    "</urlset>",
);
await fs.writeFile(
  path.join(root, "dist/robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: " +
    new URL("/sitemap.xml", env.VITE_SITE_URL).href +
    "\n",
);
const drafts = privateCatalog.products.filter((p) => !p.published);
async function inspect(dir) {
  for (const f of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) await inspect(full);
    else {
      if (f.name.endsWith(".map")) throw Error("Source map in public output");
      const content = await fs.readFile(full, "utf8");
      for (const p of drafts)
        if (content.includes(p.id) || content.includes(p.sku))
          throw Error("Draft leaked: " + p.id);
    }
  }
}
await inspect(path.join(root, "dist"));
console.log(
  `Rendered ${routes.length} static routes; checked output for draft identifiers and source maps.`,
);

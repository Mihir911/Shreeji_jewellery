const escapeXml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

export const storefrontPaths = new Set([
  "/",
  "/shop/",
  "/collections/",
  "/about/",
  "/contact/",
  "/wishlist/",
  "/enquiry/",
]);

export function resolveDynamicStorefrontPath(requestPath, catalog) {
  const match = requestPath.match(/^\/(products|categories|collections)\/([a-z0-9-]+)\/$/);
  if (!match) return null;
  const [, kind, value] = match;
  const entries =
    kind === "products"
      ? catalog.products
      : kind === "categories"
        ? catalog.categories
        : catalog.collections;
  const entry = entries.find(
    (item) => item.slug === value || item.id === value,
  );
  return entry ? { kind, value, entry } : null;
}

export function dynamicStorefrontPath(requestPath, catalog) {
  return Boolean(resolveDynamicStorefrontPath(requestPath, catalog));
}

export function sitemapXml(siteUrl, catalog) {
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

export function storefrontMeta(requestPath, siteUrl, catalog) {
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
      meta.canonical = `${siteUrl}/${kind}/${entry.slug}/`;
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

export function renderStorefrontHtml(rawHtml, meta) {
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

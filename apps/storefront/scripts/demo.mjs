// Explicit local preview only. Production preparation never imports this module.
import fs from "node:fs/promises";
import path from "node:path";
import { root } from "./prepare.mjs";
import { productSchema } from "@aurelia/catalog-contract";
export async function demoCatalog() {
  const html = await fs.readFile(
    path.resolve(root, "../../the base/jewellery-website.html"),
    "utf8",
  );
  const extract = (name) =>
    JSON.parse(html.match(new RegExp("const " + name + "=(\\[.*?\\]);"))[1]);
  const legacy = extract("DEFAULT_PRODUCTS"),
    banners = extract("DEFAULT_BANNERS");
  const slug = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const image = (url, alt) => ({ url, alt });
  const products = legacy.map((p, i) => {
    const draft = productSchema.parse({
      id: "demo-" + p.id,
      name: p.name,
      slug: slug(p.name),
      sku: "DEMO-" + p.id,
      description: p.description,
      category: slug(p.category),
      collections: [slug(p.collection)],
      images: [],
      material: p.metal,
      plating: null,
      purity: p.purity,
      gemstones: [],
      variants:
        i % 3 === 0
          ? [
              { id: "small", label: "Small (demo)" },
              { id: "medium", label: "Medium (demo)" },
              { id: "large", label: "Large (demo)" },
            ]
          : [],
      price: p.price,
      oldPrice: p.oldPrice ?? null,
      stock: p.stock ?? null,
      badge: p.badge ?? null,
      published: false,
      featured: i >= 2 && i < 10,
      trending: i % 2 === 0,
      newArrival: i < 8,
      createdAt: "2026-11-" + String(13 - i).padStart(2, "0"),
      seo: { title: null, description: null },
    });
    return {
      ...draft,
      published: true,
      images: [
        image(p.image, p.name),
        image(
          p.image.replace("w=1200", "w=1400") + "&crop=entropy",
          p.name + " — alternate demo crop",
        ),
      ],
      demoBadge: p.badge,
    };
  });
  const categories = [...new Set(legacy.map((p) => p.category))].map(
    (name) => ({
      id: slug(name),
      slug: slug(name),
      name,
      description: "Explore the " + name.toLowerCase() + " edit.",
      published: true,
      image: image(
        legacy.find((p) => p.category === name).image,
        name + " jewellery",
      ),
    }),
  );
  const collections = [...new Set(legacy.map((p) => p.collection))].map(
    (name) => ({
      id: slug(name),
      slug: slug(name),
      name,
      description: "A curated Aurelia demo edit.",
      published: true,
      image: image(
        legacy.find((p) => p.collection === name).image,
        name + " collection",
      ),
    }),
  );
  return {
    demo: true,
    products,
    categories,
    collections,
    homepage: {
      banners: banners.map((b) => ({
        id: "demo-banner-" + b.id,
        eyebrow: b.eyebrow,
        title: b.title,
        subtitle: b.subtitle,
        cta: b.cta,
        path: b.link === "#shop" ? "/shop/" : "/collections/",
        image: image(b.image, b.title),
        published: true,
      })),
      editorial: {
        title: "Diamonds that become part of your story.",
        description:
          "Signature edits built around modern romance, everyday radiance and celebration.",
        image: image(legacy[10].image, "Aurelia editorial jewellery"),
      },
      reviews: extract("DEFAULT_REVIEWS").map((r, i) => ({
        id: "demo-review-" + (i + 1),
        ...r,
      })),
    },
  };
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.join(root, "scripts/demo.mjs")
) {
  await fs.mkdir(path.join(root, "src/.generated"), { recursive: true });
  await fs.writeFile(
    path.join(root, "src/.generated/catalog.json"),
    JSON.stringify(await demoCatalog()),
  );
  console.log(
    "LOCAL DEMO: 12 archived products. Prices, specifications and codes are examples, not business facts. Production catalogue unchanged.",
  );
}

import { z } from "zod";

const text = (max = 300) => z.string().trim().min(1).max(max);
const id = text(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const nullable = (max) => text(max).nullable();
const money = z
  .number()
  .finite()
  .nonnegative()
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6)
  .nullable();

export const imageSchema = z
  .object({
    url: z
      .string()
      .url()
      .refine((value) => {
        try {
          const u = new URL(value);
          return (
            u.protocol === "https:" &&
            u.hostname === "res.cloudinary.com" &&
            /^\/[\w-]+\/image\/upload\//.test(u.pathname) &&
            !u.username &&
            !u.password &&
            !u.search &&
            !u.hash
          );
        } catch {
          return false;
        }
      }, "Use a secure Cloudinary image/upload delivery URL"),
    alt: text(300),
  })
  .strict();

export const productSchema = z
  .object({
    id,
    name: text(160),
    slug: id,
    sku: text(64).regex(/^[A-Za-z0-9._-]+$/),
    description: text(10000),
    category: id,
    collections: z.array(id),
    images: z.array(imageSchema).max(20),
    material: nullable(100),
    plating: nullable(100),
    purity: nullable(100),
    weight: nullable(100).default(null),
    gemstones: z.array(text(100)).max(30),
    variants: z.array(z.object({ id, label: text(100) }).strict()).max(100),
    price: money,
    oldPrice: money.default(null),
    stock: z.number().int().nonnegative().nullable().default(null),
    badge: nullable(40).default(null),
    published: z.boolean(),
    featured: z.boolean(),
    trending: z.boolean(),
    newArrival: z.boolean(),
    createdAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(
        (s) =>
          !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s,
      ),
    seo: z.object({ title: nullable(70), description: nullable(180) }).strict(),
  })
  .strict()
  .superRefine((p, c) => {
    if (p.published && !p.images.length)
      c.addIssue({
        code: "custom",
        path: ["images"],
        message: "Published products need an image",
      });
    if (new Set(p.variants.map((v) => v.id)).size !== p.variants.length)
      c.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Duplicate variant ID",
      });
    if (new Set(p.variants.map((v) => v.label)).size !== p.variants.length)
      c.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Duplicate variant label",
      });
    if (new Set(p.collections).size !== p.collections.length)
      c.addIssue({
        code: "custom",
        path: ["collections"],
        message: "Duplicate collection",
      });
  });

export const taxonomySchema = z
  .object({
    id,
    name: text(160),
    slug: id,
    description: z.string().max(1000),
    image: imageSchema.nullable(),
    published: z.boolean(),
  })
  .strict();

export const homepageSchema = z
  .object({
    banners: z.array(
      z
        .object({
          id,
          title: text(160),
          eyebrow: text(100),
          subtitle: text(500),
          image: imageSchema,
          cta: text(100),
          path: z
            .string()
            .regex(/^\/(?:shop\/|collections\/|categories\/)[a-z0-9/-]*$/),
          published: z.boolean(),
        })
        .strict(),
    ),
    editorial: z
      .object({
        title: text(160),
        description: text(1000),
        image: imageSchema.nullable(),
      })
      .strict(),
    reviews: z
      .array(
        z
          .object({
            id,
            name: text(100),
            city: text(100),
            text: text(1000),
            rating: z.number().int().min(1).max(5),
          })
          .strict(),
      )
      .max(50)
      .default([]),
  })
  .strict();

export function validateCatalog(raw, cloud) {
  const products = raw.products.map((p, i) => {
    try {
      return productSchema.parse(p);
    } catch (e) {
      throw Error(`products/${p.id || i}.json: ${e.message}`);
    }
  });
  const categories = z.array(taxonomySchema).parse(raw.categories);
  const collections = z.array(taxonomySchema).parse(raw.collections);
  const homepage = homepageSchema.parse(raw.homepage);

  for (const [label, list, keys] of [
    ["products", products, ["id", "slug", "sku"]],
    ["categories", categories, ["id", "slug"]],
    ["collections", collections, ["id", "slug"]],
    ["banners", homepage.banners, ["id"]],
    ["reviews", homepage.reviews, ["id"]],
  ])
    for (const key of keys) {
      const values = list.map((p) => p[key].toLowerCase());
      if (new Set(values).size !== values.length)
        throw Error(`${label}: duplicate ${key}`);
    }
  for (const p of products) {
    const category = categories.find((c) => c.id === p.category);
    if (!category || (p.published && !category.published))
      throw Error(`${p.id}: missing/unpublished category`);
    for (const ref of p.collections) {
      const c = collections.find((c) => c.id === ref);
      if (!c || (p.published && !c.published))
        throw Error(`${p.id}: missing/unpublished collection ${ref}`);
    }
  }
  for (const banner of homepage.banners.filter((item) => item.published)) {
    if (banner.path === "/shop/" || banner.path === "/collections/") continue;
    const match = banner.path.match(
      /^\/(categories|collections)\/([a-z0-9-]+)\/?$/,
    );
    const target = match
      ? (match[1] === "categories" ? categories : collections).find(
          (item) => item.slug === match[2] || item.id === match[2],
        )
      : null;
    if (!target || !target.published)
      throw Error(`${banner.id}: missing/unpublished banner target`);
  }
  const images = [
    ...products.flatMap((p) => p.images),
    ...categories.map((c) => c.image),
    ...collections.map((c) => c.image),
    ...homepage.banners.map((b) => b.image),
    homepage.editorial.image,
  ].filter(Boolean);
  if (images.length && !cloud)
    throw Error("CLOUDINARY_CLOUD_NAME is required when images exist");
  if (images.some((i) => new URL(i.url).pathname.split("/")[1] !== cloud))
    throw Error("Image belongs to a different Cloudinary cloud");
  return { products, categories, collections, homepage };
}

export function projectPublished(c) {
  return {
    products: c.products.filter((p) => p.published),
    categories: c.categories.filter((p) => p.published),
    collections: c.collections.filter((p) => p.published),
    homepage: {
      ...c.homepage,
      banners: c.homepage.banners.filter((b) => b.published),
    },
  };
}

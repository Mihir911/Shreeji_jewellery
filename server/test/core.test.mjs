import test from "node:test";
import assert from "node:assert/strict";
import { parseHttpOrigin, readConfig } from "../src/config/index.js";
import { sanitizeNext } from "../src/utils/sanitize-next.js";
import { projectPublished, validateCatalog } from "../src/validation/catalogue.schema.js";
import { readPreviewCatalog } from "../src/models/catalogue.repository.js";

const cloud = "testcloud";
const image = {
  url: `https://res.cloudinary.com/${cloud}/image/upload/aurelia/catalogue/products/test.jpg`,
  alt: "Test product",
};

function sampleCatalog() {
  const category = {
    id: "rings",
    name: "Rings",
    slug: "rings",
    description: "",
    image: null,
    published: true,
  };
  const collection = {
    id: "celeste",
    name: "Celeste",
    slug: "celeste",
    description: "",
    image: null,
    published: true,
  };
  const product = {
    id: "test-ring",
    name: "Test Ring",
    slug: "test-ring",
    sku: "TEST-1",
    description: "A verified test product.",
    category: "rings",
    collections: ["celeste"],
    images: [image],
    material: "Yellow Gold",
    plating: null,
    purity: "18KT",
    weight: "4.2 g",
    gemstones: [],
    variants: [],
    price: 1000,
    oldPrice: null,
    stock: 1,
    badge: null,
    published: true,
    featured: false,
    trending: false,
    newArrival: false,
    createdAt: "2026-11-26",
    seo: { title: null, description: null },
  };
  const draft = { ...product, id: "draft-ring", slug: "draft-ring", sku: "TEST-2", published: false };
  return {
    products: [product, draft],
    categories: [category],
    collections: [collection],
    homepage: {
      banners: [],
      editorial: { title: "Editorial", description: "Description", image: null },
      reviews: [],
    },
  };
}

test("parseHttpOrigin accepts exact HTTP(S) origins", () => {
  assert.equal(parseHttpOrigin("https://example.com", "TEST"), "https://example.com");
  assert.throws(() => parseHttpOrigin("https://example.com/path", "TEST"));
});

test("sanitizeNext rejects unsafe redirects", () => {
  assert.equal(sanitizeNext("/admin/products"), "/admin/products");
  assert.equal(sanitizeNext("//evil.example"), "/admin/");
  assert.equal(sanitizeNext("/login"), "/admin/");
  assert.equal(sanitizeNext("/admin/login"), "/admin/");
  assert.equal(sanitizeNext("/shop"), "/admin/");
});

test("catalogue validation accepts the verified product contract", () => {
  const catalog = validateCatalog(sampleCatalog(), cloud);
  assert.equal(catalog.products.length, 2);
});

test("catalogue validation rejects an unpublished category relationship", () => {
  const raw = sampleCatalog();
  raw.categories[0].published = false;
  assert.throws(() => validateCatalog(raw, cloud), /missing\/unpublished category/);
});

test("public projection excludes drafts", () => {
  const catalog = validateCatalog(sampleCatalog(), cloud);
  const published = projectPublished(catalog);
  assert.equal(published.products.length, 1);
  assert.equal(published.products[0].id, "test-ring");
});

test("local preview reads the validated snapshot", async () => {
  const catalog = await readPreviewCatalog();
  assert.equal(catalog.products.length, 12);
  assert.equal(catalog.categories.length, 7);
  assert.equal(catalog.collections.length, 11);
});

test("readConfig derives production cookie settings from the public origin", () => {
  const config = readConfig({ PUBLIC_ORIGIN: "https://example.com" });
  assert.equal(config.secure, true);
  assert.equal(config.cookieName, "__Host-aurelia_session");
  assert.equal(config.origin, "https://example.com");
  assert.equal(config.siteUrl, "https://example.com");
});

test("production requires an HTTPS public origin", () => {
  assert.throws(
    () => readConfig({ NODE_ENV: "production", PUBLIC_ORIGIN: "http://example.com" }),
    /HTTPS/,
  );
});

test("ALLOWED_ORIGINS rejects malformed entries", () => {
  assert.throws(
    () => readConfig({ ALLOWED_ORIGINS: "https://example.com/path" }),
    /ALLOWED_ORIGINS/,
  );
});

test("TRUST_PROXY accepts boolean words as one trusted hop", () => {
  assert.equal(readConfig({ TRUST_PROXY: "true" }).trustProxy, 1);
  assert.equal(readConfig({ TRUST_PROXY: "on" }).trustProxy, 1);
});

test("ALLOW_ANY_ORIGIN is local-only", () => {
  const development = readConfig({
    PUBLIC_ORIGIN: "http://localhost:4000",
    ALLOW_ANY_ORIGIN: "true",
  });
  const production = readConfig({
    NODE_ENV: "production",
    PUBLIC_ORIGIN: "https://example.com",
    ALLOW_ANY_ORIGIN: "true",
  });
  assert.equal(development.allowAnyOrigin, true);
  assert.equal(production.allowAnyOrigin, false);
});

test("development allows local loopback origins", () => {
  const config = readConfig({ PUBLIC_ORIGIN: "http://localhost:4000" });
  assert.ok(config.allowedOrigins.includes("http://127.0.0.1:4000"));
  assert.ok(config.allowedOrigins.includes("http://0.0.0.0:5174"));
  const production = readConfig({
    NODE_ENV: "production",
    PUBLIC_ORIGIN: "https://example.com",
  });
  assert.ok(!production.allowedOrigins.includes("http://127.0.0.1:4000"));
});

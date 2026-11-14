import test from "node:test";
import assert from "node:assert/strict";
import {
  productSchema,
  validateCatalog,
  projectPublished,
} from "../packages/catalog-contract/src/index.js";
import {
  enquiryLink,
  productEnquiryLink,
  productLink,
} from "../apps/storefront/src/utils/enquiry.js";
import {
  loadSelections,
  saveSelections,
} from "../apps/storefront/src/utils/storage.js";
export const fixture = {
  id: "synthetic-piece",
  name: "Synthetic fixture only",
  slug: "synthetic-piece",
  sku: "TEST-ONLY",
  description: "Automated test fixture, never business data",
  category: "test",
  collections: [],
  images: [
    {
      url: "https://res.cloudinary.com/test/image/upload/v1/fixture.jpg",
      alt: "Test fixture",
    },
  ],
  material: null,
  plating: null,
  purity: null,
  gemstones: [],
  variants: [],
  price: null,
  published: true,
  featured: false,
  trending: false,
  newArrival: false,
  createdAt: "2026-11-13",
  seo: { title: null, description: null },
};
export const data = () => ({
  products: [structuredClone(fixture)],
  categories: [
    {
      id: "test",
      slug: "test",
      name: "Test",
      description: "",
      image: null,
      published: true,
    },
  ],
  collections: [],
  homepage: {
    banners: [],
    editorial: { title: "Test", description: "Test", image: null },
  },
});
test("schema rejects unknown/missing fields, dates, price, images and duplicate variants", () => {
  assert.ok(productSchema.safeParse(fixture).success);
  for (const patch of [
    { unexpected: true },
    { sku: "" },
    { createdAt: "2026-02-31" },
    { price: -1 },
    { price: 1.234 },
    { images: [] },
    { images: [{ url: "javascript:alert(1)", alt: "bad" }] },
    {
      variants: [
        { id: "a", label: "A" },
        { id: "a", label: "B" },
      ],
    },
  ])
    assert.equal(
      productSchema.safeParse({ ...fixture, ...patch }).success,
      false,
    );
});
test("duplicates and unpublished relationships fail; projection excludes drafts", () => {
  for (const key of ["id", "slug", "sku"]) {
    const c = data();
    const other = { ...fixture, id: "other", slug: "other", sku: "OTHER" };
    other[key] = fixture[key];
    c.products.push(other);
    assert.throws(() => validateCatalog(c, "test"), /duplicate/);
  }
  for (const published of [false, undefined]) {
    const c = data();
    if (published === false) c.categories[0].published = false;
    else c.categories = [];
    assert.throws(() => validateCatalog(c, "test"));
  }
  const c = data();
  c.products.push({
    ...fixture,
    id: "private-sentinel",
    slug: "private-sentinel",
    sku: "PRIVATE",
    published: false,
    images: [],
  });
  assert.equal(
    JSON.stringify(projectPublished(validateCatalog(c, "test"))).includes(
      "private-sentinel",
    ),
    false,
  );
  assert.throws(() => validateCatalog(data(), "wrong"), /different/);
});
test("WhatsApp encodes full message and validates configuration and variant", () => {
  const url = enquiryLink(
    [{ id: fixture.id, variant: null }],
    [fixture],
    "919876543210",
    "https://example.com",
  );
  assert.match(new URL(url).searchParams.get("text"), /TEST-ONLY/);
  assert.match(
    new URL(url).searchParams.get("text"),
    /https:\/\/example.com\/products\/synthetic-piece\//,
  );
  for (const number of ["", "x", "0123456789"])
    assert.throws(() =>
      enquiryLink(
        [{ id: fixture.id }],
        [fixture],
        number,
        "https://example.com",
      ),
    );
  assert.throws(
    () =>
      enquiryLink(
        [{ id: fixture.id }],
        [{ ...fixture, variants: [{ id: "a", label: "A" }] }],
        "919876543210",
        "https://example.com",
      ),
    /variant/,
  );
  assert.throws(() =>
    enquiryLink(
      [{ id: fixture.id }],
      [fixture],
      "919876543210",
      "http://localhost:5173",
    ),
  );
});
test("product WhatsApp draft includes name, variant and canonical link", () => {
  const url = productEnquiryLink(
    fixture,
    "919876543210",
    "https://example.com",
    "Medium",
  );
  const text = new URL(url).searchParams.get("text");
  assert.match(text, /Synthetic fixture only/);
  assert.match(text, /\(Medium\)/);
  assert.match(text, /https:\/\/example\.com\/products\/synthetic-piece\//);
  assert.equal(productEnquiryLink(fixture, "", "https://example.com"), null);
  assert.match(
    productLink(fixture, "http://localhost:5173"),
    /\/products\/synthetic-piece\//,
  );
});
test("storage corruption, removal and quota failures are explicit", () => {
  assert.match(
    loadSelections({ getItem: () => "{bad" }, [fixture]).notice,
    /not been overwritten/,
  );
  assert.match(
    loadSelections(
      {
        getItem: () =>
          JSON.stringify({ version: 1, wishlist: ["deleted"], basket: [] }),
      },
      [fixture],
    ).notice,
    /removed/,
  );
  assert.match(
    saveSelections(
      {
        setItem() {
          throw Error();
        },
      },
      [],
      [],
    ),
    /could not be saved/,
  );
});

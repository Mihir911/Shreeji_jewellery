import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
test("production build renders public fixture HTML and excludes private content from every artifact", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "aurelia-catalog-"));
  await fs.mkdir(path.join(base, "products"));
  const p = {
    id: "public-fixture-only",
    name: "Synthetic published piece",
    slug: "public-fixture-only",
    sku: "FIXTURE-ONLY",
    description: "Synthetic static output verification",
    category: "test",
    collections: [],
    images: [
      {
        url: "https://res.cloudinary.com/test/image/upload/v1/fixture.jpg",
        alt: "Synthetic image",
      },
    ],
    material: "Test material",
    plating: null,
    purity: null,
    gemstones: [],
    variants: [{ id: "option-a", label: "Fixture option" }],
    price: null,
    published: true,
    featured: false,
    trending: false,
    newArrival: false,
    createdAt: "2026-11-13",
    seo: { title: "Synthetic page title", description: "Synthetic metadata" },
  };
  await fs.writeFile(
    path.join(base, "products", p.id + ".json"),
    JSON.stringify(p),
  );
  await fs.writeFile(
    path.join(base, "products/private-canary.json"),
    JSON.stringify({
      ...p,
      id: "private-canary",
      slug: "private-canary",
      sku: "DO-NOT-LEAK",
      name: "Secret draft canary",
      published: false,
    }),
  );
  await fs.writeFile(
    path.join(base, "categories.json"),
    JSON.stringify({
      entries: [
        {
          id: "test",
          slug: "test",
          name: "Test",
          description: "",
          image: null,
          published: true,
        },
      ],
    }),
  );
  await fs.writeFile(path.join(base, "collections.json"), ' {"entries":[]}');
  await fs.writeFile(
    path.join(base, "homepage.json"),
    JSON.stringify({
      banners: [],
      editorial: { title: "Test", description: "Test", image: null },
    }),
  );
  const result = spawnSync(
    process.execPath,
    ["apps/storefront/scripts/build.mjs"],
    {
      env: {
        ...process.env,
        CATALOG_DIR: base,
        CLOUDINARY_CLOUD_NAME: "test",
        VITE_SITE_URL: "https://example.com",
        VITE_WHATSAPP_NUMBER: "919876543210",
      },
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const html = await fs.readFile(
    "apps/storefront/dist/products/public-fixture-only/index.html",
    "utf8",
  );
  for (const value of [
    "Synthetic published piece",
    "Synthetic page title",
    'rel="canonical"',
    "og:image",
    "application/ld+json",
    "Synthetic static output verification",
  ])
    assert.ok(html.includes(value), value);
  assert.ok(
    (await fs.readFile("apps/storefront/dist/sitemap.xml", "utf8")).includes(
      "/products/public-fixture-only/",
    ),
  );
  assert.ok(
    (await fs.readFile("apps/storefront/dist/404.html", "utf8")).includes(
      "Piece not found",
    ),
  );
  async function walk(dir) {
    for (const f of await fs.readdir(dir, { withFileTypes: true })) {
      const target = path.join(dir, f.name);
      if (f.isDirectory()) await walk(target);
      else {
        const data = await fs.readFile(target, "utf8");
        for (const secret of [
          "private-canary",
          "DO-NOT-LEAK",
          "Secret draft canary",
        ])
          assert.ok(!data.includes(secret), target);
        assert.ok(!target.endsWith(".map"));
      }
    }
  }
  await walk("apps/storefront/dist");
  await assert.rejects(
    fs.stat("apps/storefront/dist/admin"),
    (error) => error.code === "ENOENT",
  );
  assert.ok(
    !(await fs.readFile("apps/storefront/dist/index.html", "utf8")).includes(
      'href="/admin',
    ),
  );
});

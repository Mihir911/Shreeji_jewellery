import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { demoCatalog } from "../apps/storefront/scripts/demo.mjs";
test("explicit local demo preserves original catalogue and cannot enter production source", async () => {
  const demo = await demoCatalog();
  assert.equal(demo.demo, true);
  assert.equal(demo.products.length, 12);
  assert.equal(demo.homepage.banners.length, 3);
  assert.ok(
    demo.products.every(
      (p) => p.id.startsWith("demo-") && p.sku.startsWith("DEMO-"),
    ),
  );
  assert.ok(
    demo.products.every((p) =>
      demo.categories.some((c) => c.id === p.category),
    ),
  );
  assert.ok(demo.products.some((p) => p.variants.length));
  assert.ok(demo.products.every((p) => p.images.length === 2));
  const files = await fs.readdir("apps/storefront/src/catalog/products");
  assert.equal(files.filter((f) => f.endsWith(".json")).length, 0);
  const builder = await fs.readFile(
    "apps/storefront/scripts/build.mjs",
    "utf8",
  );
  assert.ok(!builder.includes("demo.mjs"));
});

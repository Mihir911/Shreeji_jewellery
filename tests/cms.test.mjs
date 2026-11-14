import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { validateEntry } from "../apps/admin/src/validate-entry.js";
test("CMS configuration preserves IDs, direct publication and external Cloudinary library", async () => {
  const config = JSON.parse(
    await fs.readFile("apps/admin/config.json", "utf8"),
  );
  assert.equal(config.backend.name, "github");
  assert.equal(config.publish_mode, undefined);
  assert.equal(config.media_library.name, "cloudinary");
  const products = config.collections.find((c) => c.name === "products");
  assert.equal(products.identifier_field, "id");
  assert.equal(products.slug, "{{id}}");
  for (const name of ["published", "images", "variants", "sku", "seo"])
    assert.ok(products.fields.some((f) => f.name === name));
  assert.equal(config.backend.base_url, "https://admin.example.com");
});
test("CMS shared schema rejects bad taxonomy and unsupported collection", () => {
  assert.throws(() =>
    validateEntry(
      "settings",
      "categories",
      { entries: [{ id: "invalid id" }] },
      "test",
    ),
  );
  assert.throws(() => validateEntry("anything", "x", {}, "test"));
});

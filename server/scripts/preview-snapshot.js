import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFiles } from "../src/config/env.js";
import { readConfig } from "../src/config/index.js";
import { validateCatalog } from "../src/validation/catalogue.schema.js";

const serverDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const archiveDir = path.join(
  serverDir,
  "../oldBase/apps/storefront/src/catalog",
);
const previewDir = path.join(serverDir, "preview");
const readJson = async (file) =>
  JSON.parse(await fs.readFile(path.join(archiveDir, file), "utf8"));

const productDir = path.join(archiveDir, "products");
const productFiles = (await fs.readdir(productDir))
  .filter((name) => name.endsWith(".json"))
  .sort();
const products = [];
for (const file of productFiles)
  products.push(JSON.parse(await fs.readFile(path.join(productDir, file), "utf8")));

const categories = await readJson("categories.json");
const collections = await readJson("collections.json");
const homepage = await readJson("homepage.json");
loadEnvFiles();
const config = readConfig();
const catalog = validateCatalog(
  {
    products,
    categories: categories.entries || [],
    collections: collections.entries || [],
    homepage,
  },
  config.cloudName || undefined,
);

await fs.mkdir(previewDir, { recursive: true });
await fs.writeFile(
  path.join(previewDir, "catalog.json"),
  JSON.stringify(catalog, null, 2) + "\n",
);
console.log(
  `Preview snapshot: ${catalog.products.length} products, ${catalog.categories.length} categories, ${catalog.collections.length} collections`,
);

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readConfig } from "../src/config.js";
import { getDb, closeMongo, hasMongo } from "../src/mongo.js";
import { validateCatalogInput, replaceCatalogue } from "../src/catalog.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const catalogDir = path.resolve(here, "../../oldBase/apps/storefront/src/catalog");

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

async function migrate() {
  const config = readConfig();
  if (!hasMongo(config)) throw Error("MONGODB_URI is required for migration.");
  const productDir = path.join(catalogDir, "products");
  const files = (await fs.readdir(productDir))
    .filter((name) => name.endsWith(".json"))
    .sort();
  const products = [];
  for (const file of files) products.push(await readJson(path.join(productDir, file)));
  const categoriesFile = await readJson(path.join(catalogDir, "categories.json"));
  const collectionsFile = await readJson(path.join(catalogDir, "collections.json"));
  const homepage = await readJson(path.join(catalogDir, "homepage.json"));
  const raw = {
    products,
    categories: categoriesFile.entries || [],
    collections: collectionsFile.entries || [],
    homepage,
  };
  const catalog = validateCatalogInput(raw, config.cloudName);
  await replaceCatalogue(await getDb(config), catalog);
  console.log(
    `Migrated ${catalog.products.length} products, ${catalog.categories.length} categories, ${catalog.collections.length} collections and ${catalog.homepage.banners.length} banners.`,
  );
}

migrate()
  .catch((error) => {
    console.error("Migration failed: " + error.message);
    process.exitCode = 1;
  })
  .finally(() => closeMongo());

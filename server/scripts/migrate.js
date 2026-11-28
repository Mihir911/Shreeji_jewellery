import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFiles } from "../src/config/env.js";
import { readConfig } from "../src/config/index.js";
import { getDb, closeMongo, hasMongo } from "../src/infrastructure/mongo.js";
import { validateCatalog } from "../src/validation/catalogue.schema.js";
import { replaceCatalogue } from "../src/models/catalogue.repository.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const catalogDir = path.resolve(here, "../../oldBase/apps/storefront/src/catalog");

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

async function migrate() {
  loadEnvFiles();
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
  const catalog = validateCatalog(raw, config.cloudName || undefined);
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

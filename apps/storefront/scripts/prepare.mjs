import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { validateCatalog, projectPublished } from "@aurelia/catalog-contract";
export const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export async function prepare() {
  const env = { ...loadEnv("production", root, ""), ...process.env };
  const base = process.env.CATALOG_DIR || path.join(root, "src/catalog");
  await fs.mkdir(path.join(base, "products"), { recursive: true });
  const read = async (p) => {
    try {
      return JSON.parse(await fs.readFile(path.join(base, p), "utf8"));
    } catch (e) {
      throw Error(`${p}: ${e.message}`);
    }
  };
  const products = [];
  for (const name of await fs.readdir(path.join(base, "products"))) {
    if (!name.endsWith(".json")) throw Error("Only JSON product files allowed");
    const p = await read("products/" + name);
    if (name !== p.id + ".json")
      throw Error(`${name}: filename must match immutable id`);
    products.push(p);
  }
  const catalog = validateCatalog(
    {
      products,
      categories: (await read("categories.json")).entries,
      collections: (await read("collections.json")).entries,
      homepage: await read("homepage.json"),
    },
    env.CLOUDINARY_CLOUD_NAME,
  );
  const published = projectPublished(catalog);
  await fs.mkdir(path.join(root, "src/.generated"), { recursive: true });
  await fs.writeFile(
    path.join(root, "src/.generated/catalog.json"),
    JSON.stringify(published),
  );
  return { catalog: published, env, privateCatalog: catalog };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await prepare();

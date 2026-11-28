import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { validateCatalog, projectPublished } from "./schema.js";

const previewFile = fileURLToPath(
  new URL("../preview/catalog.json", import.meta.url),
);

export function emptyHomepage() {
  return {
    banners: [],
    editorial: {
      title: "Made to be remembered.",
      description:
        "Discover jewellery, save your favourites and talk to us about the details.",
      image: null,
    },
    reviews: [],
  };
}

export function validateCatalogInput(raw, cloudName) {
  return validateCatalog(raw, cloudName || undefined);
}

export async function readCatalog(db) {
  const [products, categories, collections, homepage] = await Promise.all([
    db.collection("products").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection("categories").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection("collections").find({}, { projection: { _id: 0 } }).toArray(),
    db
      .collection("homepage")
      .findOne({ _id: "homepage" }, { projection: { _id: 0 } }),
  ]);
  return {
    products,
    categories,
    collections,
    homepage: homepage || emptyHomepage(),
  };
}

export function publicCatalog(catalog) {
  return projectPublished(catalog);
}

export async function readPreviewCatalog() {
  return JSON.parse(await fs.readFile(previewFile, "utf8"));
}

async function replaceDocuments(collection, documents, options = {}) {
  await collection.deleteMany({}, options);
  if (documents.length) await collection.insertMany(documents, options);
}

async function replaceAll(db, catalog, options = {}) {
  await replaceDocuments(db.collection("products"), catalog.products, options);
  await replaceDocuments(db.collection("categories"), catalog.categories, options);
  await replaceDocuments(db.collection("collections"), catalog.collections, options);
  await db.collection("homepage").replaceOne(
    { _id: "homepage" },
    { _id: "homepage", ...catalog.homepage },
    { upsert: true, ...options },
  );
}

function transactionUnsupported(error) {
  return /Transaction numbers are only allowed on a replica set member or mongos|Transaction.*not supported|sessions are not supported/i.test(
    error?.message || "",
  );
}

async function snapshotCatalog(db) {
  return {
    products: await db.collection("products").find({}, { projection: { _id: 0 } }).toArray(),
    categories: await db.collection("categories").find({}, { projection: { _id: 0 } }).toArray(),
    collections: await db.collection("collections").find({}, { projection: { _id: 0 } }).toArray(),
    homepage:
      (await db
        .collection("homepage")
        .findOne({ _id: "homepage" }, { projection: { _id: 0 } })) ||
      emptyHomepage(),
  };
}

export async function replaceCatalogue(db, catalog) {
  const client = db.client;
  if (client && typeof client.startSession === "function") {
    const session = client.startSession();
    try {
      session.startTransaction();
      await replaceAll(db, catalog, { session });
      await session.commitTransaction();
      return;
    } catch (error) {
      await session.abortTransaction().catch(() => {});
      if (!transactionUnsupported(error)) throw error;
    } finally {
      await session.endSession();
    }
  }

  let backup = null;
  try {
    backup = await snapshotCatalog(db);
  } catch {}
  try {
    await replaceAll(db, catalog);
  } catch (error) {
    if (backup) {
      try {
        await replaceAll(db, backup);
      } catch {}
    }
    throw error;
  }
}

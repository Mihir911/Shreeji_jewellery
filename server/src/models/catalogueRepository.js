import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const previewFile = fileURLToPath(
  new URL("../../preview/catalog.json", import.meta.url),
);
const previewFixture = fileURLToPath(
  new URL("../../test/fixtures/catalog.json", import.meta.url),
);

export class CatalogueConflictError extends Error {
  constructor(actualRevision) {
    super("The catalogue changed since it was loaded.");
    this.name = "CatalogueConflictError";
    this.code = "CATALOGUE_CONFLICT";
    this.actualRevision = actualRevision;
  }
}

export class CatalogueTransactionError extends Error {
  constructor() {
    super(
      "Catalogue writes require MongoDB transactions. Use a replica set or sharded cluster.",
    );
    this.name = "CatalogueTransactionError";
    this.code = "CATALOGUE_TRANSACTION_UNAVAILABLE";
  }
}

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

export async function readCatalog(db) {
  const [products, categories, collections, homepage, meta] = await Promise.all([
    db.collection("products").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection("categories").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection("collections").find({}, { projection: { _id: 0 } }).toArray(),
    db
      .collection("homepage")
      .findOne({ _id: "homepage" }, { projection: { _id: 0 } }),
    db.collection("catalogue_meta").findOne({ _id: "catalogue" }),
  ]);
  return {
    products,
    categories,
    collections,
    homepage: homepage || emptyHomepage(),
    revision: Number(meta?.revision) || 0,
  };
}

export async function readPreviewCatalog(
  file = process.env.CATALOGUE_PREVIEW_FILE || previewFile,
) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    if (error?.code !== "ENOENT" || file !== previewFile) throw error;
    return JSON.parse(await fs.readFile(previewFixture, "utf8"));
  }
}

export async function ensureCatalogueIndexes(db) {
  await Promise.all([
    db
      .collection("products")
      .createIndex({ id: 1 }, { unique: true, name: "product_id_unique" }),
    db
      .collection("products")
      .createIndex({ slug: 1 }, { unique: true, name: "product_slug_unique" }),
    db
      .collection("products")
      .createIndex({ sku: 1 }, { unique: true, name: "product_sku_unique" }),
    db
      .collection("categories")
      .createIndex({ id: 1 }, { unique: true, name: "category_id_unique" }),
    db
      .collection("categories")
      .createIndex({ slug: 1 }, { unique: true, name: "category_slug_unique" }),
    db
      .collection("collections")
      .createIndex({ id: 1 }, { unique: true, name: "collection_id_unique" }),
    db
      .collection("collections")
      .createIndex({ slug: 1 }, { unique: true, name: "collection_slug_unique" }),
  ]);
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

export async function replaceCatalogue(db, catalog, expectedRevision) {
  await ensureCatalogueIndexes(db);
  const client = db.client;
  if (!client || typeof client.startSession !== "function")
    throw new CatalogueTransactionError();

  const session = client.startSession();
  let open = false;
  try {
    session.startTransaction();
    open = true;
    const meta = await db
      .collection("catalogue_meta")
      .findOne({ _id: "catalogue" }, { session });
    const current = Number(meta?.revision) || 0;
    if (expectedRevision !== null && expectedRevision !== undefined) {
      if (expectedRevision !== current)
        throw new CatalogueConflictError(current);
    }
    await replaceAll(db, catalog, { session });
    const revision = current + 1;
    await db.collection("catalogue_meta").replaceOne(
      { _id: "catalogue" },
      { revision, updatedAt: new Date() },
      { upsert: true, session },
    );
    await session.commitTransaction();
    open = false;
    return { revision };
  } catch (error) {
    if (open) await session.abortTransaction().catch(() => {});
    if (transactionUnsupported(error)) throw new CatalogueTransactionError();
    throw error;
  } finally {
    await session.endSession();
  }
}

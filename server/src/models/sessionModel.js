import crypto from "node:crypto";

const collectionPromises = new WeakMap();

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function hasSingleKey(index, field) {
  const keys = Object.entries(index.key || {});
  return keys.length === 1 && keys[0][0] === field && keys[0][1] === 1;
}

async function listIndexes(collection) {
  try {
    return await collection.listIndexes().toArray();
  } catch (error) {
    if (error?.code === 26 || error?.codeName === "NamespaceNotFound") return [];
    throw error;
  }
}

async function ensureIndex(collection, indexes, field, options) {
  const existing = indexes.find((index) => hasSingleKey(index, field));
  if (existing) {
    const optionsMatch =
      (options.unique === undefined || existing.unique === options.unique) &&
      (options.expireAfterSeconds === undefined ||
        existing.expireAfterSeconds === options.expireAfterSeconds);
    if (optionsMatch) return;
    await collection.dropIndex(existing.name);
  }
  await collection.createIndex({ [field]: 1 }, options);
}

async function ensureSessionIndexes(collection) {
  const indexes = await listIndexes(collection);
  await ensureIndex(collection, indexes, "tokenHash", { unique: true });
  await ensureIndex(collection, indexes, "expiresAt", { expireAfterSeconds: 0 });
}

async function sessionCollection(getDb) {
  let promise = collectionPromises.get(getDb);
  if (!promise) {
    promise = Promise.resolve(getDb())
      .then((db) => db.collection("admin_sessions"))
      .then(async (value) => {
        await ensureSessionIndexes(value);
        return value;
      })
      .catch((error) => {
        collectionPromises.delete(getDb);
        throw error;
      });
    collectionPromises.set(getDb, promise);
  }
  return promise;
}

// @desc    Find an unexpired admin session by its raw token
// @access  Internal
export async function findActiveSession(getDb, token) {
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
  const value = await sessionCollection(getDb);
  return value.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
}

// @desc    Store a new admin session
// @access  Internal
export async function createSession(getDb, token, expiresAt) {
  const value = await sessionCollection(getDb);
  await value.insertOne({
    tokenHash: hashToken(token),
    createdAt: new Date(),
    expiresAt,
  });
}

// @desc    Delete an admin session by its raw token
// @access  Internal
export async function deleteSession(getDb, token) {
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return;
  const value = await sessionCollection(getDb);
  await value.deleteOne({ tokenHash: hashToken(token) });
}

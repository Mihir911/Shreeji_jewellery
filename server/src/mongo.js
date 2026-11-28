import { MongoClient } from "mongodb";

let clientPromise = null;

export function hasMongo(config) {
  return Boolean(config.mongodbUri);
}

export async function getDb(config) {
  if (!config.mongodbUri) throw Error("MONGODB_URI is not configured.");
  if (!clientPromise) {
    clientPromise = new MongoClient(config.mongodbUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    })
      .connect()
      .catch((error) => {
        clientPromise = null;
        throw error;
      });
  }
  const client = await clientPromise;
  return client.db(config.databaseName);
}

export async function pingMongo(config) {
  if (!hasMongo(config)) return false;
  try {
    const db = await getDb(config);
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

export async function closeMongo() {
  const pending = clientPromise;
  clientPromise = null;
  if (!pending) return;
  try {
    const client = await pending;
    await client.close();
  } catch {}
}

import crypto from "node:crypto";

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function createSessionModel(getDb) {
  let collectionPromise = null;

  async function collection() {
    if (!collectionPromise) {
      collectionPromise = getDb()
        .then((db) => {
          const value = db.collection("admin_sessions");
          return value
            .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
            .then(() => value);
        })
        .catch((error) => {
          collectionPromise = null;
          throw error;
        });
    }
    return collectionPromise;
  }

  return {
    async findActive(token) {
      if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
      const value = await collection();
      return value.findOne({
        tokenHash: hashToken(token),
        expiresAt: { $gt: new Date() },
      });
    },
    async create(token, expiresAt) {
      const value = await collection();
      await value.insertOne({
        tokenHash: hashToken(token),
        createdAt: new Date(),
        expiresAt,
      });
    },
    async delete(token) {
      if (!token || !/^[a-f0-9]{64}$/i.test(token)) return;
      const value = await collection();
      await value.deleteOne({ tokenHash: hashToken(token) });
    },
  };
}

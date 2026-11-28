import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export function sanitizeNext(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  )
    return "/admin/";
  if (
    value === "/login" ||
    value.startsWith("/login?") ||
    value === "/admin/login" ||
    value.startsWith("/admin/login?")
  )
    return "/admin/";
  if (!value.startsWith("/admin")) return "/admin/";
  return value;
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function createAuth(config, getDb) {
  let sessionsPromise = null;

  async function sessions() {
    if (!sessionsPromise) {
      sessionsPromise = getDb()
        .then((db) => {
          const collection = db.collection("admin_sessions");
          return collection
            .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
            .then(() => collection);
        })
        .catch((error) => {
          sessionsPromise = null;
          throw error;
        });
    }
    return sessionsPromise;
  }

  async function readSession(req) {
    const token = req.cookies?.[config.cookieName];
    if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
    try {
      const collection = await sessions();
      return await collection.findOne({
        tokenHash: hashToken(token),
        expiresAt: { $gt: new Date() },
      });
    } catch (error) {
      error.sessionStoreError = true;
      throw error;
    }
  }

  async function login(password) {
    if (!config.passwordHash)
      return { ok: false, status: 503, error: "Admin password is not configured." };
    const value = typeof password === "string" ? password : "";
    if (!value || value.length > 128)
      return { ok: false, status: 400, error: "Enter a valid password." };
    if (!(await bcrypt.compare(value, config.passwordHash)))
      return { ok: false, status: 401, error: "Incorrect password." };
    const token = crypto.randomBytes(32).toString("hex");
    try {
      const collection = await sessions();
      await collection.insertOne({
        tokenHash: hashToken(token),
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + config.sessionHours * 3600000),
      });
    } catch {
      return { ok: false, status: 503, error: "Session storage is unavailable." };
    }
    return { ok: true, token };
  }

  async function logout(req) {
    const token = req.cookies?.[config.cookieName];
    if (!token) return;
    try {
      const collection = await sessions();
      await collection.deleteOne({ tokenHash: hashToken(token) });
    } catch {}
  }

  function setCookie(res, token) {
    res.cookie(config.cookieName, token, {
      httpOnly: true,
      secure: config.secure,
      sameSite: "lax",
      path: "/",
      maxAge: config.sessionHours * 3600000,
    });
  }

  function clearCookie(res) {
    res.clearCookie(config.cookieName, {
      httpOnly: true,
      secure: config.secure,
      sameSite: "lax",
      path: "/",
    });
  }

  function requireAdmin(req, res, next) {
    readSession(req)
      .then((session) => {
        if (!session) return res.status(401).json({ error: "Authentication required." });
        req.adminSession = session;
        next();
      })
      .catch(() => res.status(503).json({ error: "Session storage is unavailable." }));
  }

  async function requirePage(req, res, next) {
    const session = await readSession(req);
    if (!session) {
      const target = req.originalUrl || req.url || "/admin/";
      return res.redirect(
        "/admin/login?next=" + encodeURIComponent(sanitizeNext(target)),
      );
    }
    req.adminSession = session;
    next();
  }

  return {
    readSession,
    login,
    logout,
    setCookie,
    clearCookie,
    requireAdmin,
    requirePage,
    passwordConfigured: Boolean(config.passwordHash),
  };
}

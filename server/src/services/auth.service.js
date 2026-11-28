import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export function createAuth(config, sessions) {
  async function readSession(req) {
    const token = req.cookies?.[config.cookieName];
    if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
    return sessions.findActive(token);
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
      await sessions.create(
        token,
        new Date(Date.now() + config.sessionHours * 3600000),
      );
    } catch {
      return { ok: false, status: 503, error: "Session storage is unavailable." };
    }
    return { ok: true, token };
  }

  async function logout(req) {
    try {
      await sessions.delete(req.cookies?.[config.cookieName]);
    } catch {}
  }

  return { readSession, login, logout };
}

export { sanitizeNext } from "../utils/sanitize-next.js";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import {
  createSession,
  deleteSession,
  findActiveSession,
} from "../models/sessionModel.js";

// @desc    Read the admin session from the request cookie
// @access  Internal
export async function readAdminSession(runtime, req) {
  const token = req.cookies?.[runtime.config.cookieName];
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
  return findActiveSession(runtime.getDb, token);
}

// @desc    Validate the admin password and create a session
// @access  Internal
export async function loginAdmin(runtime, password) {
  const config = runtime.config;
  if (!config.passwordHash)
    return { ok: false, status: 503, error: "Admin password is not configured." };
  const value = typeof password === "string" ? password : "";
  if (!value || value.length > 128)
    return { ok: false, status: 400, error: "Enter a valid password." };
  if (!(await bcrypt.compare(value, config.passwordHash)))
    return { ok: false, status: 401, error: "Incorrect password." };
  const token = crypto.randomBytes(32).toString("hex");
  try {
    await createSession(
      runtime.getDb,
      token,
      new Date(Date.now() + config.sessionHours * 3600000),
    );
  } catch {
    return { ok: false, status: 503, error: "Session storage is unavailable." };
  }
  return { ok: true, token };
}

// @desc    Delete the admin session from the request cookie
// @access  Internal
export async function logoutAdmin(runtime, req) {
  const token = req.cookies?.[runtime.config.cookieName];
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return;
  await deleteSession(runtime.getDb, token);
}

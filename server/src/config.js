import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const serverDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
dotenv.config({ path: path.join(serverDir, ".env"), quiet: true });
dotenv.config({ path: path.resolve(serverDir, "../.env"), quiet: true });

export function parseHttpOrigin(value, label) {
  const raw = String(value || "").trim().replace(/\/+$/, "");
  const parsed = new URL(raw);
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.origin !== raw ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash ||
    parsed.username ||
    parsed.password
  )
    throw Error(`${label} must be an exact HTTP(S) origin`);
  return raw;
}

function optionalOrigin(value, label) {
  if (!value) return "";
  return parseHttpOrigin(value, label);
}

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === "") return fallback;
  return /^(1|true|yes|on)$/i.test(String(value).trim());
}

function parseTrustProxy(value) {
  const raw = String(value ?? "").trim();
  if (!raw || /^(false|off|no|0)$/i.test(raw)) return false;
  if (/^(true|yes|on)$/i.test(raw)) return 1;
  if (/^\d+$/.test(raw)) return Number(raw);
  return raw;
}

export function readConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || "development";
  const origin = parseHttpOrigin(
    env.PUBLIC_ORIGIN || env.APP_ORIGIN || "http://localhost:4000",
    "PUBLIC_ORIGIN",
  );
  const parsedOrigin = new URL(origin);
  if (nodeEnv === "production" && parsedOrigin.protocol !== "https:")
    throw Error("PUBLIC_ORIGIN must use HTTPS in production");
  const secure = parsedOrigin.protocol === "https:";
  const siteUrl =
    optionalOrigin(env.PUBLIC_SITE_URL, "PUBLIC_SITE_URL") || origin;
  const databaseName = String(env.MONGODB_DB || "aurelia").trim();
  if (!/^[a-z0-9_-]{1,64}$/i.test(databaseName))
    throw Error("MONGODB_DB is invalid");
  const cloudName = String(env.CLOUDINARY_CLOUD_NAME || "").trim();
  if (cloudName && !/^[a-z0-9_-]{1,80}$/i.test(cloudName))
    throw Error("CLOUDINARY_CLOUD_NAME is invalid");
  const uploadPreset = String(env.CLOUDINARY_UPLOAD_PRESET || "").trim();
  if (uploadPreset && !/^[a-zA-Z0-9_-]{1,80}$/.test(uploadPreset))
    throw Error("CLOUDINARY_UPLOAD_PRESET is invalid");
  const whatsapp = String(env.STORE_WHATSAPP_NUMBER || "").trim();
  if (whatsapp && !/^[1-9]\d{7,14}$/.test(whatsapp))
    throw Error("STORE_WHATSAPP_NUMBER must contain international digits only");
  const sessionHours = Math.min(
    Math.max(Number(env.ADMIN_SESSION_HOURS) || 12, 1),
    168,
  );
  const port = Number(env.PORT) || 4000;
  const localHosts = ["localhost", "127.0.0.1", "0.0.0.0"];
  const devOrigins =
    nodeEnv !== "production" && localHosts.includes(parsedOrigin.hostname)
      ? [
          `http://localhost:${port}`,
          `http://127.0.0.1:${port}`,
          `http://0.0.0.0:${port}`,
          "http://localhost:5173",
          "http://localhost:5174",
          "http://127.0.0.1:5173",
          "http://127.0.0.1:5174",
          "http://0.0.0.0:5173",
          "http://0.0.0.0:5174",
        ]
      : [];
  const configuredOrigins = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => parseHttpOrigin(item, "ALLOWED_ORIGINS"));
  const allowedOrigins = [origin, ...devOrigins, ...configuredOrigins];
  return {
    origin,
    originHostname: parsedOrigin.hostname,
    secure,
    cookieName: secure ? "__Host-aurelia_session" : "aurelia_session",
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    previewFromSnapshot: parseBoolean(
      env.PREVIEW_FROM_SNAPSHOT,
      nodeEnv !== "production",
    ),
    allowAnyOrigin:
      parseBoolean(env.ALLOW_ANY_ORIGIN) && nodeEnv !== "production",
    mongodbUri: String(env.MONGODB_URI || "").trim(),
    databaseName,
    passwordHash: String(env.ADMIN_PASSWORD_HASH || "").trim(),
    sessionHours,
    siteUrl,
    whatsapp,
    cloudName,
    uploadPreset,
    allowedOrigins: [...new Set(allowedOrigins)],
    port,
    nodeEnv,
  };
}

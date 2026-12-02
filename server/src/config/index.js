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

function parsePort(value) {
  if (value === undefined || value === "") return 4000;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("PORT must be an integer between 1 and 65535");
  return port;
}

function validMongoUri(value) {
  return /^mongodb(?:\+srv)?:\/\/\S+$/i.test(value);
}

function validBcryptHash(value) {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value);
}

export function assertProductionConfig(config) {
  if (config.nodeEnv !== "production") return;
  if (!config.mongodbUri)
    throw Error("MONGODB_URI is required in production");
  if (!config.passwordHash)
    throw Error("ADMIN_PASSWORD_HASH is required in production");
  if (config.previewFromSnapshot)
    throw Error("PREVIEW_FROM_SNAPSHOT must be false in production");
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
  const siteUrl = optionalOrigin(env.PUBLIC_SITE_URL, "PUBLIC_SITE_URL") || origin;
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
  const port = parsePort(env.PORT);
  const mongodbUri = String(env.MONGODB_URI || "").trim();
  if (mongodbUri && !validMongoUri(mongodbUri))
    throw Error("MONGODB_URI must use mongodb:// or mongodb+srv://");
  const passwordHash = String(env.ADMIN_PASSWORD_HASH || "").trim();
  if (passwordHash && !validBcryptHash(passwordHash))
    throw Error("ADMIN_PASSWORD_HASH must be a valid bcrypt hash");
  const previewFromSnapshot = parseBoolean(
    env.PREVIEW_FROM_SNAPSHOT,
    nodeEnv !== "production",
  );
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
    previewFromSnapshot,
    previewOnly: previewFromSnapshot && !mongodbUri && nodeEnv !== "production",
    allowAnyOrigin:
      parseBoolean(env.ALLOW_ANY_ORIGIN) &&
      nodeEnv !== "production" &&
      localHosts.includes(parsedOrigin.hostname),
    mongodbUri,
    databaseName,
    passwordHash,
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

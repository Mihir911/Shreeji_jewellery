import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SignJWT, jwtVerify } from "jose";
import { ownerToken, popup } from "./worker/index.js";
import { validateCatalog } from "@aurelia/catalog-contract";

const here = path.dirname(fileURLToPath(import.meta.url));
const brandAsset = (name) => {
  try {
    return `data:image/png;base64,${fs.readFileSync(path.join(here, "public", "brand", name)).toString("base64")}`;
  } catch {
    return "";
  }
};
const BRAND_LOGO = brandAsset("shreeji-logo-light.png");
const BRAND_TEXT = brandAsset("shreeji-text-light.png");
const encoder = new TextEncoder();
const SESSION_COOKIE = "__Host-aurelia_session";
const STATE_COOKIE = "__Host-aurelia-state";
const MAX_BODY = 4096;
const MAX_API_BODY = 2 * 1024 * 1024;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 5;
const loginFailures = new Map();

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".yml": "text/yaml; charset=utf-8",
};

const digest = (value) =>
  crypto.createHash("sha256").update(String(value)).digest();

export function passwordMatches(candidate, expected) {
  return crypto.timingSafeEqual(digest(candidate), digest(expected));
}

export function sanitizeNext(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  )
    return "/";
  return value;
}

export function readConfig(env = process.env) {
  const origin = String(env.ADMIN_ORIGIN || "")
    .trim()
    .replace(/\/+$/, "");
  const parsed = new URL(origin);
  if (
    parsed.protocol !== "https:" ||
    parsed.origin !== origin ||
    parsed.pathname !== "/"
  )
    throw Error("ADMIN_ORIGIN must be an exact HTTPS origin");
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12)
    throw Error("ADMIN_PASSWORD must be at least 12 characters");
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32)
    throw Error("SESSION_SECRET must be at least 32 characters");
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET)
    throw Error("GitHub OAuth client credentials are required");
  if (!/^\d+$/.test(String(env.OWNER_GITHUB_ID || "")))
    throw Error("OWNER_GITHUB_ID must be the numeric GitHub account ID");
  if (!/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO || ""))
    throw Error("GITHUB_REPO must be owner/repository");
  const siteUrl = String(env.CMS_SITE_URL || "https://www.example.com")
    .trim()
    .replace(/\/+$/, "");
  const parsedSite = new URL(siteUrl);
  if (parsedSite.protocol !== "https:" || parsedSite.origin !== siteUrl)
    throw Error("CMS_SITE_URL must be an exact HTTPS origin");
  const branch = String(env.CMS_BRANCH || "main").trim();
  if (!/^[\w./-]{1,120}$/.test(branch))
    throw Error("CMS_BRANCH is invalid");
  const cloudName = String(env.CLOUDINARY_CLOUD_NAME || "").trim();
  if (cloudName && !/^[a-z0-9_-]{1,80}$/.test(cloudName))
    throw Error("CLOUDINARY_CLOUD_NAME is invalid");
  const uploadPreset = String(env.CLOUDINARY_UPLOAD_PRESET || "").trim();
  if (uploadPreset && !/^[A-Za-z0-9_-]{1,80}$/.test(uploadPreset))
    throw Error("CLOUDINARY_UPLOAD_PRESET is invalid");
  const whatsapp = String(env.STORE_WHATSAPP_NUMBER || "").trim();
  if (whatsapp && !/^[1-9]\d{7,14}$/.test(whatsapp))
    throw Error("STORE_WHATSAPP_NUMBER must be international digits");
  return {
    origin,
    password: env.ADMIN_PASSWORD,
    sessionSecret: env.SESSION_SECRET,
    githubClientId: env.GITHUB_CLIENT_ID,
    githubClientSecret: env.GITHUB_CLIENT_SECRET,
    ownerGithubId: String(env.OWNER_GITHUB_ID),
    githubRepo: env.GITHUB_REPO,
    branch,
    siteUrl,
    cloudinaryCloudName: cloudName,
    cloudinaryUploadPreset: uploadPreset,
    whatsapp,
    sessionHours: Math.min(
      Math.max(Number(env.ADMIN_SESSION_HOURS) || 12, 1),
      168,
    ),
  };
}

function oauthEnv(config) {
  return {
    ADMIN_ORIGIN: config.origin,
    GITHUB_CLIENT_ID: config.githubClientId,
    GITHUB_CLIENT_SECRET: config.githubClientSecret,
    OWNER_GITHUB_ID: config.ownerGithubId,
    GITHUB_REPO: config.githubRepo,
  };
}

async function newSession(
  config,
  sid = crypto.randomBytes(32).toString("hex"),
) {
  const passwordProof = crypto
    .createHmac("sha256", config.sessionSecret)
    .update(config.password)
    .digest("hex")
    .slice(0, 32);
  const token = await new SignJWT({
    sid,
    passwordProof,
    type: "session",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(config.origin)
    .setAudience("aurelia-admin")
    .setIssuedAt()
    .setExpirationTime(`${config.sessionHours}h`)
    .sign(encoder.encode(config.sessionSecret));
  return { sid, token };
}

async function readSession(request, config) {
  const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(
      token,
      encoder.encode(config.sessionSecret),
      {
        algorithms: ["HS256"],
        issuer: config.origin,
        audience: "aurelia-admin",
        requiredClaims: ["exp", "iat", "sid", "passwordProof"],
      },
    );
    if (payload.type !== "session" || typeof payload.sid !== "string")
      return null;
    const expected = crypto
      .createHmac("sha256", config.sessionSecret)
      .update(config.password)
      .digest("hex")
      .slice(0, 32);
    if (!passwordMatches(payload.passwordProof, expected)) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(header = "") {
  const result = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 1) continue;
    result[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return result;
}

function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearCookie(name) {
  return cookie(name, "", 0);
}

function securityHeaders(extra = {}) {
  return {
    "Cache-Control": "no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    ...extra,
  };
}

function send(response, status, body = "", headers = {}, method = "GET") {
  const payload = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  response.writeHead(status, {
    ...securityHeaders(),
    "Content-Length": payload.length,
    ...headers,
  });
  response.end(method === "HEAD" ? undefined : payload);
}

function redirect(response, location, headers = {}) {
  send(response, 302, "", { Location: location, ...headers });
}

function fail(response, status = 403, message = "Access denied.") {
  send(response, status, message, {
    "Content-Type": "text/plain; charset=utf-8",
  });
}

function requestOrigin(request) {
  const forwarded = request.headers["x-forwarded-proto"];
  const protocol =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)
      ?.split(",")[0]
      .trim() || (request.socket.encrypted ? "https" : "http");
  const hostHeader =
    request.headers["x-forwarded-host"] || request.headers.host;
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader)
    ?.split(",")[0]
    .trim();
  return `${protocol}://${host}`.toLowerCase();
}

function readBody(request, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Error("Body too large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function sendJson(response, status, value) {
  send(response, status, JSON.stringify(value), {
    "Content-Type": "application/json; charset=utf-8",
  });
}

function loginKey(request) {
  const forwarded = request.headers["x-forwarded-for"];
  return (
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)
      ?.split(",")[0]
      .trim() ||
    request.socket.remoteAddress ||
    "unknown"
  );
}

function loginBlocked(request) {
  const key = loginKey(request);
  const item = loginFailures.get(key);
  if (!item) return false;
  if (item.reset <= Date.now()) {
    loginFailures.delete(key);
    return false;
  }
  return item.count >= MAX_LOGIN_FAILURES;
}

function recordLoginFailure(request) {
  const key = loginKey(request);
  const now = Date.now();
  const item = loginFailures.get(key);
  if (!item || item.reset <= now)
    loginFailures.set(key, { count: 1, reset: now + LOGIN_WINDOW_MS });
  else item.count++;
}

function clearLoginFailures(request) {
  loginFailures.delete(loginKey(request));
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}

function loginPage(error = "", next = "/") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#0d0a07">
<link rel="icon" href="${BRAND_LOGO || "data:,"}">
<title>Shreeji Jewellers Admin Dashboard</title>
<style>
:root{--bg:#0f0c08;--panel:#17130e;--cream:#f4ecde;--gold:#cba55d;--muted:#a99b87;--line:#3c3021;--wine:#6d2632}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 85% 0,#2e1d0d,#0d0a07 43%);color:var(--cream);font-family:Arial,Helvetica,sans-serif;min-height:100vh}button,input,textarea,select{font:inherit}button{cursor:pointer}.login{position:fixed;inset:0;z-index:100;background:#0d0a07;display:grid;place-items:center}.loginbox{width:min(440px,92vw);background:#17120d;border:1px solid #5c4528;padding:40px;border-radius:24px;text-align:center;box-shadow:0 35px 100px #0008}.brand{display:flex;align-items:center;justify-content:center;gap:10px}.brand img.brand-mark{width:40px;height:40px;object-fit:contain;filter:drop-shadow(0 0 8px rgba(203,165,93,.2))}.brand img.brand-wordmark{width:160px;height:auto;filter:drop-shadow(0 0 8px rgba(203,165,93,.2))}h1,h2,h3{font-family:Georgia,serif;font-weight:400}.loginbox h1{font-size:48px;margin:18px 0 8px}.muted{color:var(--muted)}input,textarea,select{width:100%;background:#0f0c08;color:white;border:1px solid #4b3a25;padding:12px;border-radius:9px;outline:0}.btn{border:0;background:linear-gradient(135deg,#e0c278,#a6742b);color:#181006;padding:12px 16px;border-radius:8px;font-weight:700}.full{width:100%;margin-top:12px}.error{padding:11px 12px;border:1px solid #8f3f4d;background:#6d263222;color:#f0c8cf;border-radius:9px;font-size:12px;line-height:1.5;margin:0 0 14px}.foot{display:block;margin-top:12px;font-size:10px;letter-spacing:1px;text-transform:uppercase}
</style>
</head>
<body>
<div class="login">
  <div class="loginbox">
    <div class="brand">
      <img class="brand-mark" src="${BRAND_LOGO}" alt="Shreeji Jewellers logo">
      <img class="brand-wordmark" src="${BRAND_TEXT}" alt="Shreeji Jewellers">
    </div>
    <h1>Admin Dashboard</h1>
    <p class="muted">Separate from the customer website.</p>
    ${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
    <form method="post" action="/login">
      <input type="hidden" name="next" value="${escapeHtml(next)}">
      <input id="password" name="password" type="password" placeholder="Password" required autofocus autocomplete="current-password" spellcheck="false" aria-label="Administrator password">
      <button class="btn full" type="submit">Open Dashboard</button>
    </form>
    <small class="muted foot">Private · authorised owner only</small>
  </div>
</div>
</body>
</html>`;
}

async function handleApi(request, response, url, config) {
  if (url.pathname === "/api/config") {
    if (request.method !== "GET")
      return fail(response, 405, "Method not allowed.");
    return sendJson(response, 200, {
      repo: config.githubRepo,
      branch: config.branch,
      siteUrl: config.siteUrl,
      whatsapp: config.whatsapp,
      cloudName: config.cloudinaryCloudName,
      uploadPreset: config.cloudinaryUploadPreset,
    });
  }
  if (url.pathname === "/api/validate") {
    if (request.method !== "POST")
      return fail(response, 405, "Method not allowed.");
    if (
      !String(request.headers["content-type"] || "").startsWith(
        "application/json",
      )
    )
      return sendJson(response, 415, { error: "Use application/json." });
    let raw;
    try {
      raw = JSON.parse(await readBody(request, MAX_API_BODY));
    } catch (error) {
      return sendJson(response, error.message === "Body too large" ? 413 : 400, {
        error:
          error.message === "Body too large"
            ? "Catalogue payload is too large."
            : "Catalogue payload is not valid JSON.",
      });
    }
    try {
      const catalog = validateCatalog(raw, config.cloudinaryCloudName);
      return sendJson(response, 200, {
        ok: true,
        counts: {
          products: catalog.products.length,
          categories: catalog.categories.length,
          collections: catalog.collections.length,
          banners: catalog.homepage.banners.length,
          reviews: catalog.homepage.reviews.length,
        },
      });
    } catch (error) {
      return sendJson(response, 422, {
        error: String(error.message || "Catalogue validation failed."),
      });
    }
  }
  return sendJson(response, 404, { error: "Unknown admin API route." });
}

function defaultDocument(distDir) {
  const dashboard = path.join(distDir, "dashboard.html");
  return fs.existsSync(dashboard) ? dashboard : path.join(distDir, "index.html");
}

function ensureDist(distDir) {
  return fs.existsSync(defaultDocument(distDir));
}

function resolveStatic(distDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  const relative = decoded.replace(/^\/+/, "");
  const target = path.resolve(distDir, relative || "index.html");
  if (target !== distDir && !target.startsWith(distDir + path.sep)) return null;
  return target;
}

async function serveFile(request, response, filePath, stat) {
  const type =
    MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
  response.writeHead(200, {
    ...securityHeaders(),
    "Content-Type": type,
    "Content-Length": stat.size,
  });
  if (request.method === "HEAD") return response.end();
  fs.createReadStream(filePath)
    .on("error", () => response.destroy())
    .pipe(response);
}

async function serveStatic(request, response, pathname, distDir) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return fail(response, 405, "Method not allowed.");
  if (!ensureDist(distDir))
    return fail(response, 503, "Admin build is missing.");
  const clean = pathname.replace(/\/+$/, "") || "/";
  let target;
  if (clean === "/" || clean === "/dashboard" || clean === "/index.html") {
    target = defaultDocument(distDir);
  } else if (clean === "/cms") {
    target = path.join(distDir, "index.html");
  } else {
    target = resolveStatic(distDir, pathname);
  }
  if (!target) return fail(response, 404, "Not found.");
  try {
    let stat = await fsp.stat(target);
    if (stat.isDirectory()) {
      target = path.join(target, "index.html");
      stat = await fsp.stat(target);
    }
    return await serveFile(request, response, target, stat);
  } catch {
    if (!path.extname(pathname)) {
      const fallback = defaultDocument(distDir);
      try {
        return await serveFile(
          request,
          response,
          fallback,
          await fsp.stat(fallback),
        );
      } catch {
        return fail(response, 503, "Admin build is missing.");
      }
    }
    return fail(response, 404, "Not found.");
  }
}

async function handleAuth(request, response, url, config, session) {
  if (
    url.searchParams.get("provider") !== "github" ||
    url.searchParams.get("site_id") !== new URL(config.origin).hostname
  )
    return fail(response, 400, "Invalid authorization request.");
  const state = crypto.randomBytes(32).toString("hex");
  const signed = await new SignJWT({
    state,
    origin: config.origin,
    sid: session.sid,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .setIssuer(config.origin)
    .setAudience("aurelia-oauth")
    .sign(encoder.encode(config.sessionSecret));
  const destination = new URL("https://github.com/login/oauth/authorize");
  destination.search = new URLSearchParams({
    client_id: config.githubClientId,
    redirect_uri: config.origin + "/callback",
    scope: "repo",
    state,
  }).toString();
  redirect(response, destination.href, {
    "Set-Cookie": cookie(STATE_COOKIE, signed, 600),
  });
}

async function handleCallback(
  request,
  response,
  url,
  config,
  session,
  exchange,
) {
  if (url.searchParams.has("error"))
    return fail(response, 400, "GitHub authorization failed.");
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const signed = parseCookies(request.headers.cookie)[STATE_COOKIE];
  if (!state || !code || !signed)
    return fail(response, 400, "OAuth state is missing.");
  try {
    const { payload } = await jwtVerify(
      signed,
      encoder.encode(config.sessionSecret),
      {
        algorithms: ["HS256"],
        issuer: config.origin,
        audience: "aurelia-oauth",
        requiredClaims: ["exp", "iat", "sid"],
      },
    );
    if (
      payload.state !== state ||
      payload.origin !== config.origin ||
      payload.sid !== session.sid
    )
      throw Error("State mismatch");
    const token = await exchange(code, oauthEnv(config));
    const result = await popup(token, config.origin);
    const body = Buffer.from(await result.text());
    const headers = Object.fromEntries(result.headers);
    response.writeHead(result.status, {
      ...securityHeaders(),
      ...headers,
      "Content-Length": body.length,
    });
    response.end(body);
  } catch {
    fail(response, 403, "GitHub authorization could not be verified.");
  }
}

async function handleLogin(request, response, url) {
  const next = sanitizeNext(url.searchParams.get("next"));
  send(response, 200, loginPage("", next), {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function handleLoginPost(request, response, config) {
  if (loginBlocked(request)) {
    send(response, 429, loginPage("Too many attempts. Wait 15 minutes."), {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": "900",
    });
    return;
  }
  const contentType = request.headers["content-type"] || "";
  if (!contentType.startsWith("application/x-www-form-urlencoded")) {
    send(response, 415, loginPage("Unsupported request."), {
      "Content-Type": "text/html; charset=utf-8",
    });
    return;
  }
  let body;
  try {
    body = new URLSearchParams(await readBody(request));
  } catch {
    return fail(response, 413, "Request too large.");
  }
  const candidate = body.get("password") || "";
  const next = sanitizeNext(body.get("next"));
  if (!passwordMatches(candidate, config.password)) {
    recordLoginFailure(request);
    const remaining = loginBlocked(request)
      ? "Too many attempts. Wait 15 minutes."
      : "Incorrect password.";
    send(response, 401, loginPage(remaining, next), {
      "Content-Type": "text/html; charset=utf-8",
    });
    return;
  }
  clearLoginFailures(request);
  const { token } = await newSession(config);
  redirect(response, next, {
    "Set-Cookie": cookie(SESSION_COOKIE, token, config.sessionHours * 3600),
  });
}

export function createAdminServer(config, options = {}) {
  const distDir = path.resolve(options.distDir || path.join(here, "dist"));
  const exchange = options.exchange || ownerToken;

  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://admin.local");
      if (url.pathname === "/health" && request.method === "GET")
        return send(response, 200, "ok", {
          "Content-Type": "text/plain; charset=utf-8",
        });
      if (requestOrigin(request) !== config.origin)
        return fail(response, 403, "Unknown admin host.");

      const session = await readSession(request, config);
      if (url.pathname === "/login") {
        if (session) return redirect(response, "/");
        if (request.method === "GET")
          return handleLogin(request, response, url);
        if (request.method === "POST")
          return handleLoginPost(request, response, config);
        return fail(response, 405, "Method not allowed.");
      }
      if (url.pathname === "/logout") {
        if (request.method !== "GET" && request.method !== "POST")
          return fail(response, 405, "Method not allowed.");
        return redirect(response, "/login", {
          "Set-Cookie": clearCookie(SESSION_COOKIE),
        });
      }
      if (!session) {
        if (request.method === "GET" || request.method === "HEAD") {
          const next = sanitizeNext(request.url || "/");
          return redirect(response, "/login?next=" + encodeURIComponent(next));
        }
        return fail(response, 401, "Authentication required.");
      }
      if (url.pathname.startsWith("/api/"))
        return handleApi(request, response, url, config);
      if (request.method !== "GET" && request.method !== "HEAD")
        return fail(response, 405, "Method not allowed.");
      if (url.pathname === "/config.yml")
        return send(response, 200, "{}", {
          "Content-Type": "application/json; charset=utf-8",
        });
      if (url.pathname === "/auth")
        return handleAuth(request, response, url, config, session);
      if (url.pathname === "/callback")
        return handleCallback(
          request,
          response,
          url,
          config,
          session,
          exchange,
        );
      return serveStatic(request, response, url.pathname, distDir);
    } catch {
      fail(response, 500, "Administration request failed.");
    }
  });
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const config = readConfig();
    const server = createAdminServer(config);
    const port = Number(process.env.PORT) || 10000;
    server.listen(port, "0.0.0.0", () => {
      console.log(`Shreeji admin listening on ${config.origin}`);
    });
  } catch (error) {
    console.error("Shreeji admin cannot start: " + error.message);
    process.exit(1);
  }
}

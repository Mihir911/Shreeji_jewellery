import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SignJWT, jwtVerify } from "jose";
import { ownerToken, popup } from "./worker/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const encoder = new TextEncoder();
const SESSION_COOKIE = "__Host-aurelia_session";
const STATE_COOKIE = "__Host-aurelia-state";
const MAX_BODY = 4096;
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
  return {
    origin,
    password: env.ADMIN_PASSWORD,
    sessionSecret: env.SESSION_SECRET,
    githubClientId: env.GITHUB_CLIENT_ID,
    githubClientSecret: env.GITHUB_CLIENT_SECRET,
    ownerGithubId: String(env.OWNER_GITHUB_ID),
    githubRepo: env.GITHUB_REPO,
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

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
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
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#0d0a07">
<title>Aurelia administration</title>
<style>
  :root { color-scheme: dark; --cream:#f4ecde; --gold:#cba55d; --wine:#6d2632; --ink:#0d0a07; }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; padding:24px;
    background:radial-gradient(circle at 80% 0,#2e1d0d,#0d0a07 46%);
    color:var(--cream); font:14px/1.6 Arial,sans-serif; }
  main { width:min(100%,420px); padding:38px 34px; border:1px solid #5c4528;
    background:linear-gradient(145deg,#17110b,#0e0a07); box-shadow:0 30px 90px #0009; }
  .brand { font:30px Georgia,serif; letter-spacing:7px; text-align:center; }
  .brand span { color:var(--gold); }
  .line { height:1px; margin:22px 0 26px;
    background:linear-gradient(90deg,transparent,var(--gold),transparent); }
  p { margin:0 0 20px; color:#b8a68d; text-align:center; }
  label { display:block; margin-bottom:8px; color:#d8c7ab; font-size:11px;
    letter-spacing:2px; text-transform:uppercase; }
  input { width:100%; padding:13px 14px; border:1px solid #5c4528; border-radius:0;
    background:#0b0806; color:var(--cream); font:16px Georgia,serif; outline:none; }
  input:focus { border-color:var(--gold); box-shadow:0 0 0 2px #cba55d33; }
  button { width:100%; margin-top:20px; padding:14px; border:1px solid var(--gold);
    background:var(--gold); color:#181006; cursor:pointer;
    font:700 11px Arial,sans-serif; letter-spacing:2px; text-transform:uppercase; }
  button:hover { background:#ddbd7e; }
  .error { margin:0 0 18px; padding:10px 12px; border:1px solid #8f3f4d;
    background:#6d263222; color:#f0c8cf; text-align:center; }
  .foot { margin:24px 0 0; font-size:10px; letter-spacing:1px; color:#7f715f; }
</style>
</head>
<body>
<main>
  <div class="brand">AUREL<span>IA</span></div>
  <div class="line"></div>
  <p>Catalogue control room</p>
  ${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
  <form method="post" action="/login">
    <input type="hidden" name="next" value="${escapeHtml(next)}">
    <label for="password">Administrator password</label>
    <input id="password" name="password" type="password" required autofocus
      autocomplete="current-password" spellcheck="false">
    <button type="submit">Enter administration</button>
  </form>
  <p class="foot">PRIVATE · AUTHORISED OWNER ONLY</p>
</main>
</body>
</html>`;
}

function ensureDist(distDir) {
  return fs.existsSync(path.join(distDir, "index.html"));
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
  let target = resolveStatic(distDir, pathname);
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
      const fallback = path.join(distDir, "index.html");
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
      console.log(`Aurelia admin listening on ${config.origin}`);
    });
  } catch (error) {
    console.error("Aurelia admin cannot start: " + error.message);
    process.exit(1);
  }
}

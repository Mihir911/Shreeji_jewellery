import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
const encoder = new TextEncoder();
const fail = (status = 403) =>
  new Response("Access denied. Please sign in again or contact the owner.", {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain",
      "X-Content-Type-Options": "nosniff",
    },
  });
const cookie = (v, age = 600) =>
  `__Host-aurelia-state=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const keys = new Map();
export async function verifyAccess(token, env, remote) {
  if (!token || !env.ACCESS_ISSUER || !env.ACCESS_AUD || !env.OWNER_EMAIL)
    throw Error("Missing Access configuration");
  const issuer = new URL(env.ACCESS_ISSUER);
  if (
    issuer.protocol !== "https:" ||
    !issuer.hostname.endsWith(".cloudflareaccess.com") ||
    issuer.pathname !== "/"
  )
    throw Error("Invalid Access issuer");
  const url = new URL("/cdn-cgi/access/certs", issuer);
  if (!keys.has(url.href)) keys.set(url.href, createRemoteJWKSet(url));
  const result = await jwtVerify(token, remote || keys.get(url.href), {
    issuer: issuer.origin,
    audience: env.ACCESS_AUD,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "iat", "sub", "email"],
  });
  if (!result.protectedHeader.kid || result.payload.email !== env.OWNER_EMAIL)
    throw Error("Wrong owner");
  return result.payload;
}
async function jsonFetch(url, options = {}, fetcher = fetch) {
  const response = await fetcher(url, {
    ...options,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error("Provider request failed");
  return response.json();
}
export async function ownerToken(code, env, fetcher = fetch) {
  const result = await jsonFetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: env.ADMIN_ORIGIN + "/callback",
      }),
    },
    fetcher,
  );
  if (typeof result.access_token !== "string" || result.error)
    throw Error("OAuth failed");
  const headers = {
    Authorization: "Bearer " + result.access_token,
    Accept: "application/vnd.github+json",
    "User-Agent": "Aurelia-CMS",
  };
  const user = await jsonFetch(
    "https://api.github.com/user",
    { headers },
    fetcher,
  );
  if (String(user.id) !== env.OWNER_GITHUB_ID) throw Error("Wrong owner");
  if (!/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO))
    throw Error("Invalid repository");
  const repo = await jsonFetch(
    "https://api.github.com/repos/" + env.GITHUB_REPO,
    { headers },
    fetcher,
  );
  if (repo.private !== true || repo.permissions?.push !== true)
    throw Error("Private repository push permission required");
  return result.access_token;
}
export function popup(token, origin) {
  const nonce = crypto.randomUUID();
  const payload = JSON.stringify(
    "authorization:github:success:" +
      JSON.stringify({ token, provider: "github" }),
  ).replace(/</g, "\\u003c");
  const script = `const origin=${JSON.stringify(origin)};const opener=window.opener;if(opener){const receive=e=>{if(e.origin!==origin||e.source!==opener||e.data!=='authorizing:github')return;opener.postMessage(${payload},origin);window.removeEventListener('message',receive);window.close();};window.addEventListener('message',receive);opener.postMessage('authorizing:github',origin);}`;
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Authenticating Aurelia</title><p>Completing login. If this popup stays open, close it and retry from the admin.</p><script nonce="${nonce}">${script}</script>`,
    {
      headers: {
        "Content-Type": "text/html;charset=UTF-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'`,
        "Set-Cookie": cookie("", 0),
      },
    },
  );
}
export function createHandler({
  access = verifyAccess,
  exchange = ownerToken,
} = {}) {
  return async (request, env) => {
    try {
      const url = new URL(request.url);
      if (
        !env.ADMIN_ORIGIN ||
        url.origin !== env.ADMIN_ORIGIN ||
        url.protocol !== "https:"
      )
        return fail();
      if (request.method !== "GET") return fail(405);
      // Every path, including OAuth and direct assets, requires signed Access identity.
      const identity = await access(
        request.headers.get("Cf-Access-Jwt-Assertion"),
        env,
      );
      if (url.pathname === "/config.yml")
        return new Response("{}", {
          status: 200,
          headers: {
            "Content-Type": "application/json;charset=UTF-8",
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
            "X-Content-Type-Options": "nosniff",
          },
        });
      if (url.pathname === "/auth") {
        if (
          url.searchParams.get("provider") !== "github" ||
          url.searchParams.get("site_id") !== new URL(env.ADMIN_ORIGIN).hostname
        )
          return fail(400);
        if (
          !env.STATE_SECRET ||
          env.STATE_SECRET.length < 32 ||
          !env.GITHUB_CLIENT_ID
        )
          return fail(503);
        const random = crypto.getRandomValues(new Uint8Array(32));
        const state = Array.from(random, (x) =>
          x.toString(16).padStart(2, "0"),
        ).join("");
        const signed = await new SignJWT({
          state,
          origin: env.ADMIN_ORIGIN,
          sub: identity.sub,
        })
          .setProtectedHeader({ alg: "HS256" })
          .setIssuedAt()
          .setExpirationTime("10m")
          .setAudience("aurelia-oauth")
          .sign(encoder.encode(env.STATE_SECRET));
        const dest = new URL("https://github.com/login/oauth/authorize");
        dest.search = new URLSearchParams({
          client_id: env.GITHUB_CLIENT_ID,
          redirect_uri: env.ADMIN_ORIGIN + "/callback",
          scope: "repo",
          state,
        }).toString();
        return new Response(null, {
          status: 302,
          headers: {
            Location: dest.href,
            "Set-Cookie": cookie(signed),
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
          },
        });
      }
      if (url.pathname === "/callback") {
        if (url.searchParams.has("error")) return fail(400);
        const state = url.searchParams.get("state"),
          code = url.searchParams.get("code");
        const signed = request.headers
          .get("Cookie")
          ?.split(";")
          .map((s) => s.trim())
          .find((s) => s.startsWith("__Host-aurelia-state="))
          ?.slice("__Host-aurelia-state=".length);
        if (!state || !code || !signed || !env.STATE_SECRET) return fail(400);
        const { payload } = await jwtVerify(
          signed,
          encoder.encode(env.STATE_SECRET),
          {
            algorithms: ["HS256"],
            audience: "aurelia-oauth",
            requiredClaims: ["exp", "iat", "sub"],
          },
        );
        if (
          payload.state !== state ||
          payload.origin !== env.ADMIN_ORIGIN ||
          payload.sub !== identity.sub
        )
          return fail(400);
        return popup(await exchange(code, env), env.ADMIN_ORIGIN);
      }
      const response = await env.ASSETS.fetch(request);
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store");
      headers.set("X-Robots-Tag", "noindex, nofollow");
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "no-referrer");
      return new Response(response.body, { status: response.status, headers });
    } catch {
      return new Response(
        "Authentication or configuration failed. Close the popup, sign in and retry.",
        {
          status: 403,
          headers: { "Cache-Control": "no-store", "Set-Cookie": cookie("", 0) },
        },
      );
    }
  };
}
export default { fetch: createHandler() };

import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from "jose";
import {
  createHandler,
  verifyAccess,
  ownerToken,
  popup,
} from "../apps/admin/worker/index.js";
const env = {
  ADMIN_ORIGIN: "https://admin.example.com",
  ACCESS_ISSUER: "https://test.cloudflareaccess.com",
  ACCESS_AUD: "aud",
  OWNER_EMAIL: "owner@example.com",
  STATE_SECRET: "a".repeat(64),
  GITHUB_CLIENT_ID: "fixture",
  OWNER_GITHUB_ID: "123",
  GITHUB_REPO: "owner/private",
  ASSETS: { fetch: () => new Response("protected asset") },
};
const request = (p, headers = {}) =>
  new Request(env.ADMIN_ORIGIN + p, { headers });
test("all routes fail closed without Access; alternate host denied before assets", async () => {
  const h = createHandler();
  for (const p of ["/", "/config.yml", "/assets/cms.js", "/auth", "/callback"])
    assert.equal((await h(request(p), env)).status, 403);
  assert.equal(
    (await h(new Request("https://bypass.workers.dev/"), env)).status,
    403,
  );
});
test("RS256 JWT validates signature, issuer, audience, expiry, owner and kid", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey);
  jwk.kid = "test";
  const keys = createLocalJWKSet({ keys: [jwk] });
  const token = async (patch = {}, options = {}) =>
    new SignJWT({ email: env.OWNER_EMAIL, ...patch })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setSubject("owner")
      .setIssuedAt()
      .setIssuer(options.issuer || env.ACCESS_ISSUER)
      .setAudience(options.aud || "aud")
      .setExpirationTime(options.exp || "5m")
      .sign(privateKey);
  assert.equal((await verifyAccess(await token(), env, keys)).sub, "owner");
  for (const t of [
    await token({ email: "other@example.com" }),
    await token({}, { aud: "wrong" }),
    await token({}, { issuer: "https://wrong.example.com" }),
    await token({}, { exp: "-1m" }),
  ])
    await assert.rejects(() => verifyAccess(t, env, keys));
});
test("state roundtrip, origin-bound popup and callback rejections", async () => {
  let exchanged = 0;
  const h = createHandler({
    access: async () => ({ sub: "owner" }),
    exchange: async () => {
      exchanged++;
      return "test-token";
    },
  });
  assert.equal((await h(request("/config.yml"), env)).status, 200);
  const auth = await h(
    request("/auth?provider=github&site_id=admin.example.com"),
    env,
  );
  assert.equal(auth.status, 302);
  const state = new URL(auth.headers.get("Location")).searchParams.get("state");
  assert.equal(state.length, 64);
  const cookie = auth.headers.get("Set-Cookie").split(";")[0];
  for (const p of [
    "/callback?code=x",
    "/callback?code=x&state=bad",
    "/auth?provider=wrong&site_id=admin.example.com",
  ])
    assert.notEqual((await h(request(p, { Cookie: cookie }), env)).status, 200);
  const result = await h(
    request("/callback?code=x&state=" + state, { Cookie: cookie }),
    env,
  );
  assert.equal(result.status, 200);
  assert.equal(exchanged, 1);
  const html = await result.text();
  assert.match(html, /e.source!==opener/);
  assert.match(html, /e.origin!==origin/);
  assert.ok(!html.includes("postMessage('*'"));
});
test("GitHub rejects wrong identity, missing permission and provider errors", async () => {
  for (const mode of ["wrong-owner", "no-push", "provider"]) {
    let calls = 0;
    const fetcher = async () => {
      calls++;
      return mode === "provider"
        ? new Response("", { status: 500 })
        : Response.json(
            calls === 1
              ? { access_token: "secret" }
              : calls === 2
                ? { id: mode === "wrong-owner" ? 999 : 123 }
                : { private: true, permissions: { push: false } },
          );
    };
    await assert.rejects(() => ownerToken("code", env, fetcher));
  }
});

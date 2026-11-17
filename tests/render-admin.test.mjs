import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  createAdminServer,
  passwordMatches,
  sanitizeNext,
} from "../apps/admin/render-server.mjs";

const config = {
  origin: "https://admin.example.com",
  password: "fixture-password-123",
  sessionSecret: "s".repeat(64),
  githubClientId: "fixture-client",
  githubClientSecret: "fixture-secret",
  ownerGithubId: "123",
  githubRepo: "owner/private",
  branch: "main",
  siteUrl: "https://www.example.com",
  cloudinaryCloudName: "test",
  cloudinaryUploadPreset: "unsigned-fixture",
  whatsapp: "919876543210",
  sessionHours: 12,
};

function request(port, urlPath, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: urlPath,
        method: options.method || "GET",
        headers: {
          Host: "admin.example.com",
          "X-Forwarded-Proto": "https",
          ...(options.headers || {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("error", reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

test("password, next-path and login gate helpers fail closed", () => {
  assert.equal(
    passwordMatches("fixture-password-123", "fixture-password-123"),
    true,
  );
  assert.equal(passwordMatches("wrong", "fixture-password-123"), false);
  assert.equal(sanitizeNext("/collections/products"), "/collections/products");
  for (const value of [
    "https://evil.example.com",
    "//evil.example.com",
    "/\\evil",
    "/ok\r\nLocation: https://evil.example.com",
    null,
  ])
    assert.equal(sanitizeNext(value), "/");
});

test("admin server protects every route and binds OAuth to the password session", async (t) => {
  const dist = await fs.mkdtemp(path.join(os.tmpdir(), "aurelia-admin-"));
  await fs.writeFile(
    path.join(dist, "index.html"),
    "<!doctype html><title>Aurelia admin shell</title>",
  );
  await fs.writeFile(
    path.join(dist, "dashboard.html"),
    "<!doctype html><title>Aurelia dashboard shell</title>",
  );
  await fs.mkdir(path.join(dist, "assets"));
  await fs.writeFile(path.join(dist, "assets", "app.js"), "console.log(1)");
  await fs.writeFile(path.join(dist, "config.yml"), "should-not-be-served");

  let exchanges = 0;
  const server = createAdminServer(config, {
    distDir: dist,
    exchange: async () => {
      exchanges++;
      return "fixture-github-token";
    },
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  t.after(() => new Promise((resolve) => server.close(resolve)));

  assert.equal((await request(port, "/health")).status, 200);
  assert.equal(
    (await request(port, "/health", { headers: { Host: "other.example.com" } }))
      .status,
    200,
  );
  assert.equal(
    (await request(port, "/", { headers: { Host: "other.example.com" } }))
      .status,
    403,
  );

  const anonymous = await request(port, "/");
  assert.equal(anonymous.status, 302);
  assert.match(anonymous.headers.location, /^\/login\?next=/);
  assert.equal((await request(port, "/assets/app.js")).status, 302);

  const login = await request(port, "/login");
  assert.equal(login.status, 200);
  assert.match(login.body, /type="password"/);
  assert.doesNotMatch(login.body, /fixture-password-123/);

  const wrong = await request(port, "/login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "password=wrong&next=%2F",
  });
  assert.equal(wrong.status, 401);

  const accepted = await request(port, "/login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "password=fixture-password-123&next=%2Fcollections%2Fproducts",
  });
  assert.equal(accepted.status, 302);
  assert.equal(accepted.headers.location, "/collections/products");
  const session = accepted.headers["set-cookie"][0].split(";")[0];
  const cookieHeader = { Cookie: session };

  const shell = await request(port, "/", { headers: cookieHeader });
  assert.equal(shell.status, 200);
  assert.match(shell.body, /Aurelia dashboard shell/);
  const cms = await request(port, "/cms", { headers: cookieHeader });
  assert.equal(cms.status, 200);
  assert.match(cms.body, /Aurelia admin shell/);
  const apiConfig = await request(port, "/api/config", {
    headers: cookieHeader,
  });
  assert.equal(apiConfig.status, 200);
  const apiConfigBody = JSON.parse(apiConfig.body);
  assert.equal(apiConfigBody.repo, "owner/private");
  assert.equal(apiConfigBody.branch, "main");
  assert.equal(apiConfigBody.siteUrl, "https://www.example.com");
  assert.equal(apiConfigBody.cloudName, "test");
  assert.equal(apiConfigBody.uploadPreset, "unsigned-fixture");
  assert.equal(apiConfigBody.whatsapp, "919876543210");
  assert.ok(!apiConfig.body.includes(config.password));
  assert.ok(!apiConfig.body.includes(config.sessionSecret));
  const asset = await request(port, "/assets/app.js", {
    headers: cookieHeader,
  });
  assert.equal(asset.status, 200);
  assert.equal(asset.body, "console.log(1)");
  const configYml = await request(port, "/config.yml", {
    headers: cookieHeader,
  });
  assert.equal(configYml.status, 200);
  assert.equal(configYml.body, "{}");

  const invalidApi = await request(port, "/api/validate", {
    method: "POST",
    headers: { Cookie: session, "Content-Type": "application/json" },
    body: JSON.stringify({ products: [], categories: [], collections: [], homepage: {} }),
  });
  assert.equal(invalidApi.status, 422);
  assert.match(invalidApi.body, /error/);
  const validCatalogue = {
    products: [],
    categories: [],
    collections: [],
    homepage: {
      banners: [],
      editorial: { title: "Test", description: "Test", image: null },
      reviews: [],
    },
  };
  const validApi = await request(port, "/api/validate", {
    method: "POST",
    headers: { Cookie: session, "Content-Type": "application/json" },
    body: JSON.stringify(validCatalogue),
  });
  assert.equal(validApi.status, 200);
  assert.deepEqual(JSON.parse(validApi.body).counts, {
    products: 0,
    categories: 0,
    collections: 0,
    banners: 0,
    reviews: 0,
  });

  const auth = await request(
    port,
    "/auth?provider=github&site_id=admin.example.com",
    { headers: cookieHeader },
  );
  assert.equal(auth.status, 302);
  assert.match(
    auth.headers.location,
    /^https:\/\/github\.com\/login\/oauth\/authorize/,
  );
  const state = new URL(auth.headers.location).searchParams.get("state");
  const stateCookie = auth.headers["set-cookie"][0].split(";")[0];

  const noSessionCallback = await request(
    port,
    `/callback?code=fixture&state=${state}`,
    { headers: { Cookie: stateCookie } },
  );
  assert.equal(noSessionCallback.status, 302);
  assert.equal(exchanges, 0);

  const callback = await request(
    port,
    `/callback?code=fixture&state=${state}`,
    { headers: { Cookie: `${session}; ${stateCookie}` } },
  );
  assert.equal(callback.status, 200);
  assert.equal(exchanges, 1);
  assert.match(callback.body, /authorization:github:success/);
  assert.match(callback.body, /e\.origin!==origin/);
  assert.ok(!callback.body.includes("postMessage('*'"));

  const loggedOut = await request(port, "/logout", { headers: cookieHeader });
  assert.equal(loggedOut.status, 302);
  assert.match(loggedOut.headers["set-cookie"][0], /Max-Age=0/);
});

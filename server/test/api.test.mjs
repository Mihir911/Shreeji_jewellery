import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import { readConfig } from "../src/config/index.js";

const passwordHash = bcrypt.hashSync("correct-password", 4);
const allowedOrigin = "http://localhost:5174";

function memoryCollection() {
  const sessions = new Map();
  return {
    createIndex: async () => {},
    listIndexes: () => ({ toArray: async () => [] }),
    dropIndex: async () => {},
    insertOne: async (doc) => sessions.set(doc.tokenHash, doc),
    findOne: async (query) => {
      const doc = sessions.get(query.tokenHash);
      if (!doc) return null;
      if (query.expiresAt?.$gt && doc.expiresAt <= query.expiresAt.$gt) return null;
      return doc;
    },
    deleteOne: async (query) => sessions.delete(query.tokenHash),
  };
}

function memoryDb() {
  const sessions = memoryCollection();
  return {
    collection: (name) =>
      name === "admin_sessions"
        ? sessions
        : {
            find: () => ({ toArray: async () => [] }),
            findOne: async () => null,
            deleteMany: async () => {},
            insertMany: async () => {},
            replaceOne: async () => {},
          },
  };
}

function failingCatalogueDb() {
  const sessions = memoryCollection();
  return {
    collection: (name) => {
      if (name === "admin_sessions") return sessions;
      throw Error("catalogue database unavailable");
    },
  };
}

function appConfig(overrides = {}) {
  return readConfig({
    PUBLIC_ORIGIN: "http://localhost:4000",
    ADMIN_PASSWORD_HASH: passwordHash,
    CLOUDINARY_CLOUD_NAME: "testcloud",
    ...overrides,
  });
}

async function withServer(app, callback) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  try {
    await callback(port);
  } finally {
    server.close();
    await once(server, "close");
  }
}

function request(port, method, requestPath, options = {}) {
  const body = options.raw ?? (options.body ? JSON.stringify(options.body) : null);
  const headers = {
    ...(body
      ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) }
      : {}),
    ...options.headers,
  };
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: "127.0.0.1", port, method, path: requestPath, headers },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () =>
          resolve({ status: res.statusCode, headers: res.headers, body: data }),
        );
      },
    );
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function signIn(port) {
  const response = await request(port, "POST", "/api/login", {
    headers: { Origin: allowedOrigin },
    body: { password: "correct-password" },
  });
  assert.equal(response.status, 200);
  return String(response.headers["set-cookie"]?.[0] || "").split(";")[0];
}

test("mutations require an allowed Origin header", async () => {
  const app = createApp(appConfig(), { getDb: async () => memoryDb(), previewOnly: true });
  await withServer(app, async (port) => {
    const missing = await request(port, "POST", "/api/login", {
      body: { password: "wrong" },
    });
    const unknown = await request(port, "POST", "/api/login", {
      headers: { Origin: "https://evil.example" },
      body: { password: "wrong" },
    });
    const allowed = await request(port, "POST", "/api/login", {
      headers: { Origin: allowedOrigin },
      body: { password: "wrong" },
    });
    assert.equal(missing.status, 403);
    assert.equal(unknown.status, 403);
    assert.equal(allowed.status, 401);
  });
});

test("local ALLOW_ANY_ORIGIN reaches authentication for unknown origins", async () => {
  const app = createApp(appConfig({ ALLOW_ANY_ORIGIN: "true" }), {
    getDb: async () => memoryDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const unknown = await request(port, "POST", "/api/login", {
      headers: { Origin: "https://evil.example" },
      body: { password: "wrong" },
    });
    const missing = await request(port, "POST", "/api/login", {
      body: { password: "wrong" },
    });
    assert.equal(unknown.status, 401);
    assert.equal(missing.status, 401);
  });
});

test("production accepts the deployed site's own origin even with stale ALLOWED_ORIGINS", async () => {
  const config = appConfig({
    NODE_ENV: "production",
    PUBLIC_ORIGIN: "https://shreeji-jewellers-r171.onrender.com",
    ALLOWED_ORIGINS: "https://stale.example",
  });
  const app = createApp(config, { getDb: async () => memoryDb(), previewOnly: true });
  await withServer(app, async (port) => {
    const headers = {
      Host: "shreeji-jewellers-r171.onrender.com",
    };
    const own = await request(port, "POST", "/api/login", {
      headers: { ...headers, Origin: "https://shreeji-jewellers-r171.onrender.com" },
      body: { password: "wrong" },
    });
    const withPath = await request(port, "POST", "/api/login", {
      headers: { ...headers, Origin: "https://shreeji-jewellers-r171.onrender.com/admin" },
      body: { password: "wrong" },
    });
    const foreign = await request(port, "POST", "/api/login", {
      headers: { ...headers, Origin: "https://evil.example" },
      body: { password: "wrong" },
    });
    assert.equal(own.status, 401);
    assert.equal(withPath.status, 401);
    assert.equal(foreign.status, 403);
  });
});

test("production host gate covers admin pages and admin APIs", async () => {
  const config = appConfig({
    NODE_ENV: "production",
    PUBLIC_ORIGIN: "https://example.com",
  });
  const app = createApp(config, { getDb: async () => memoryDb(), previewOnly: true });
  await withServer(app, async (port) => {
    for (const path of ["/api/session", "/api/admin/catalogue", "/admin/login"]) {
      const response = await request(port, "GET", path, {
        headers: { Host: "evil.example" },
      });
      assert.equal(response.status, 403, `${path} was not host-gated`);
    }
    const allowed = await request(port, "GET", "/api/session", {
      headers: { Host: "example.com" },
    });
    assert.equal(allowed.status, 200);
  });
});

test("X-Forwarded-For cannot bypass the login limiter when proxy trust is off", async () => {
  const app = createApp(appConfig({ TRUST_PROXY: "false" }), {
    getDb: async () => memoryDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const statuses = [];
    for (let index = 0; index < 11; index++) {
      const response = await request(port, "POST", "/api/login", {
        headers: {
          Origin: allowedOrigin,
          "X-Forwarded-For": `198.51.100.${index + 1}`,
        },
        body: { password: "wrong" },
      });
      statuses.push(response.status);
    }
    assert.equal(statuses.filter((status) => status === 401).length, 10);
    assert.equal(statuses.at(-1), 429);
  });
});

test("successful login sets an HttpOnly SameSite session cookie", async () => {
  const app = createApp(appConfig(), {
    getDb: async () => memoryDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const cookie = await signIn(port);
    assert.match(cookie, /^aurelia_session=[a-f0-9]{64}$/);
    const response = await request(port, "POST", "/api/login", {
      headers: { Origin: allowedOrigin },
      body: { password: "correct-password" },
    });
    assert.match(response.headers["set-cookie"][0], /HttpOnly/i);
    assert.match(response.headers["set-cookie"][0], /SameSite=Lax/i);
    assert.match(response.headers["set-cookie"][0], /Path=\//);
    assert.ok(cookie);
  });
});

test("session storage failures return 503 instead of authentication failures", async () => {
  const app = createApp(appConfig(), {
    getDb: async () => {
      throw Error("database unavailable");
    },
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const cookie = "aurelia_session=" + "a".repeat(64);
    const apiSession = await request(port, "GET", "/api/session", {
      headers: { Cookie: cookie },
    });
    const page = await request(port, "GET", "/admin/", {
      headers: { Cookie: cookie },
    });
    assert.equal(apiSession.status, 503);
    assert.equal(page.status, 503);
  });
});

test("validation errors return 422 and database failures return 503", async () => {
  const app = createApp(appConfig(), {
    getDb: async () => failingCatalogueDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const cookie = await signIn(port);
    const invalid = await request(port, "POST", "/api/admin/catalogue", {
      headers: { Origin: allowedOrigin, Cookie: cookie },
      body: { revision: 0, products: [] },
    });
    const revisionMissing = await request(port, "POST", "/api/admin/catalogue", {
      headers: { Origin: allowedOrigin, Cookie: cookie },
      body: {
        products: [],
        categories: [],
        collections: [],
        homepage: {
          banners: [],
          editorial: { title: "Title", description: "Description", image: null },
          reviews: [],
        },
      },
    });
    const unavailable = await request(port, "POST", "/api/admin/catalogue", {
      headers: { Origin: allowedOrigin, Cookie: cookie },
      body: {
        revision: 0,
        products: [],
        categories: [],
        collections: [],
        homepage: {
          banners: [],
          editorial: { title: "Title", description: "Description", image: null },
          reviews: [],
        },
      },
    });
    assert.equal(invalid.status, 422);
    assert.equal(revisionMissing.status, 428);
    assert.equal(unavailable.status, 503);
  });
});

test("API errors use the application/problem+json envelope", async () => {
  const app = createApp(appConfig(), {
    getDb: async () => memoryDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const response = await request(port, "POST", "/api/login", {
      headers: { Origin: "https://evil.example" },
      body: { password: "wrong" },
    });
    assert.equal(response.status, 403);
    assert.match(String(response.headers["content-type"]), /application\/problem\+json/);
    const body = JSON.parse(response.body);
    assert.equal(body.type, "about:blank");
    assert.equal(body.status, 403);
    assert.equal(body.code, "ORIGIN_NOT_PERMITTED");
    assert.equal(body.detail, "Request origin is not permitted.");
    assert.equal(body.error, body.detail);
  });
});

test("POST /admin/login no longer renders an HTML error page", async () => {
  const app = createApp(appConfig(), {
    getDb: async () => memoryDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const response = await request(port, "POST", "/admin/login", {
      headers: { Origin: allowedOrigin },
      body: { password: "wrong" },
    });
    assert.equal(response.status, 404);
    assert.match(String(response.headers["content-type"]), /application\/problem\+json/);
    assert.equal(JSON.parse(response.body).code, "ROUTE_NOT_FOUND");
    assert.doesNotMatch(response.body, /<html/i);
  });
});

test("public catalogue and config contracts remain available", async () => {
  const app = createApp(
    appConfig({
      CLOUDINARY_CLOUD_NAME: "dowxzfye6",
      CLOUDINARY_UPLOAD_PRESET: "demo-upload-preset",
    }),
    {
      getDb: async () => memoryDb(),
      previewOnly: true,
    },
  );
  await withServer(app, async (port) => {
    const catalogue = await request(port, "GET", "/api/catalogue");
    assert.equal(catalogue.status, 200);
    assert.equal(catalogue.headers["cache-control"], "no-store");
    assert.match(String(catalogue.headers.vary), /Cookie/);
    assert.match(String(catalogue.headers.vary), /Origin/);
    const body = JSON.parse(catalogue.body);
    assert.ok(Array.isArray(body.products));
    assert.ok(body.products.length > 0);
    assert.ok(body.products.every((product) => product.published));

    const config = await request(port, "GET", "/api/public-config");
    assert.equal(config.status, 200);
    const publicConfig = JSON.parse(config.body);
    assert.equal(publicConfig.cloudName, "dowxzfye6");
    assert.ok(!("uploadPreset" in publicConfig));
  });
});

test("POST /api/logout ends the session and GET logout does not mutate it", async () => {
  const app = createApp(appConfig(), {
    getDb: async () => memoryDb(),
    previewOnly: true,
  });
  await withServer(app, async (port) => {
    const cookie = await signIn(port);
    const wrongMethod = await request(port, "GET", "/admin/logout", {
      headers: { Cookie: cookie },
    });
    assert.equal(wrongMethod.status, 405);
    const stillSignedIn = await request(port, "GET", "/api/session", {
      headers: { Cookie: cookie },
    });
    assert.equal(JSON.parse(stillSignedIn.body).authenticated, true);

    const response = await request(port, "POST", "/api/logout", {
      headers: { Origin: allowedOrigin, Cookie: cookie },
    });
    assert.equal(response.status, 200);
    assert.match(String(response.headers["set-cookie"]?.[0] || ""), /Expires=/i);
    const session = await request(port, "GET", "/api/session", {
      headers: { Cookie: cookie },
    });
    assert.equal(JSON.parse(session.body).authenticated, false);
  });
});

test("admin build assets stay public while the shell remains guarded", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "aurelia-admin-"));
  const adminDir = path.join(root, "build");
  const adminPublicDir = path.join(root, "public");
  await fs.mkdir(path.join(adminDir, "assets"), { recursive: true });
  await fs.mkdir(adminPublicDir, { recursive: true });
  await fs.writeFile(path.join(adminDir, "assets", "app.css"), "body{}");
  await fs.writeFile(path.join(adminDir, "index.html"), "<html>admin</html>");

  try {
    const app = createApp(appConfig(), {
      getDb: async () => memoryDb(),
      previewOnly: true,
      adminDir,
      adminPublicDir,
    });
    await withServer(app, async (port) => {
      const asset = await request(port, "GET", "/admin/assets/app.css");
      assert.equal(asset.status, 200);
      assert.match(String(asset.headers["content-type"]), /text\/css/);

      const shell = await request(port, "GET", "/admin/index.html");
      assert.equal(shell.status, 302);
      assert.equal(shell.headers.location, "/admin/");

      const guarded = await request(port, "GET", "/admin/");
      assert.equal(guarded.status, 302);
      assert.match(String(guarded.headers.location || ""), /\/admin\/login/);

      const cookie = await signIn(port);
      const authedShell = await request(port, "GET", "/admin/", {
        headers: { Cookie: cookie },
      });
      assert.equal(authedShell.status, 200);
      assert.match(String(authedShell.headers["content-type"]), /text\/html/);
      assert.equal(authedShell.headers["cache-control"], "no-store");
    });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

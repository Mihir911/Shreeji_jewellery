import { chromium } from "@playwright/test";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const base = path.resolve("apps/admin/dist");
const server = http.createServer(async (req, res) => {
  try {
    const route = new URL(req.url, "http://localhost").pathname;
    const target = path.join(base, route === "/" ? "index.html" : route);
    if (!target.startsWith(base + path.sep)) throw Error();
    res.setHeader(
      "Content-Type",
      target.endsWith(".js")
        ? "text/javascript"
        : target.endsWith(".css")
          ? "text/css"
          : "text/html",
    );
    res.end(await fs.readFile(target));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page
    .getByText("Login with GitHub", { exact: false })
    .waitFor({ timeout: 30000 });
  assert.deepEqual(errors, []);
  console.log(
    "Bundled Decap CMS mounted and displayed GitHub login without runtime page errors. This bypasses hosting only in an isolated test server; no production authentication or media operation was tested.",
  );
} finally {
  await browser?.close();
  server.close();
}

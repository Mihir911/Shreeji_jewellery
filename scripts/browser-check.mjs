import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import assert from "node:assert/strict";
// Run after npm test has generated a synthetic catalogue. Never deploy fixture output.
const base = path.resolve("apps/storefront/dist");
const server = http.createServer(async (req, res) => {
  try {
    const route = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const target = path.join(
      base,
      route.endsWith("/") ? route + "index.html" : route,
    );
    if (!target.startsWith(base + path.sep)) throw Error();
    const body = await fs.readFile(target);
    res.setHeader(
      "Content-Type",
      target.endsWith(".js")
        ? "text/javascript"
        : target.endsWith(".css")
          ? "text/css"
          : "text/html",
    );
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end(await fs.readFile(path.join(base, "404.html")));
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://res.cloudinary.com/**", (route) => route.abort());
  await page.goto(url + "/products/public-fixture-only/");
  await page.getByRole("button", { name: "♡ Save piece" }).click();
  await page
    .getByRole("button", { name: "Add to enquiry", exact: true })
    .click();
  assert.ok(await page.getByText("Choose a variant first.").isVisible());
  await page.getByLabel("Choose a variant").selectOption("option-a");
  await page.getByRole("button", { name: "View image 1", exact: true }).click();
  await page
    .getByRole("button", { name: "Add to enquiry", exact: true })
    .click();
  await page.goto(url + "/enquiry/");
  assert.ok(
    await page
      .getByRole("link", { name: "Synthetic published piece" })
      .isVisible(),
  );
  await page.reload();
  assert.ok(
    await page
      .getByRole("link", { name: "Synthetic published piece" })
      .isVisible(),
  );
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  assert.ok(await page.getByText("Your enquiry basket is empty.").isVisible());
  await page.goto(url + "/wishlist/");
  assert.ok(
    await page
      .getByRole("heading", { name: "Synthetic published piece" })
      .isVisible(),
  );
  await page.goto(url + "/shop/");
  await page.getByLabel("Search", { exact: true }).fill("no-match");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  assert.ok(
    await page
      .getByText("No pieces to show yet. Please check back soon.")
      .isVisible(),
  );
  await page.goBack();
  assert.ok(
    await page
      .getByRole("heading", { name: "Synthetic published piece" })
      .isVisible(),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fs.mkdir("docs/screenshots", { recursive: true });
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(url + "/");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `overflow at ${width}`,
    );
    await page.screenshot({
      path: `docs/screenshots/home-${width}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "Menu", exact: true })
      .getAttribute("aria-expanded"),
    "true",
  );
  const response = await page.goto(url + "/missing-piece/");
  assert.equal(response.status(), 404);
  assert.deepEqual(errors, []);
  console.log(
    "Browser checks passed: hydration, wishlist, basket persistence/removal, search/back navigation, 390/768/1440px overflow, reduced-motion layout, mobile menu, real local HTTP 404.",
  );
} finally {
  await browser?.close();
  server.close();
}

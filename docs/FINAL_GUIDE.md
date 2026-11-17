# Aurelia operating guide — local implementation

This guide describes the implemented local code and configuration templates. It is not a production-readiness certificate. External setup and live verification are still pending; see VERIFICATION.md, DEPLOYMENT.md and RENDER_DEPLOYMENT.md. No account, OAuth app, DNS record or live catalogue has been created. The current deployment target is Render; Cloudflare references below are historical unless explicitly marked.

## 1. What the project does

Aurelia is a React jewellery discovery website with favourites and a WhatsApp enquiry basket. Visitors have no accounts or payment checkout. Catalogue JSON is the source of truth. The protected admin commits owner edits to one private GitHub repository. A successful storefront build then makes published content visible. There are exactly two intended deployments: public Render static storefront and one integrated Render admin Node service (password gate, GitHub OAuth, custom dashboard, optional Decap fallback and asset protection together).

```text
jwellery_web/
  AGENTS.md / agent.md / arch.md / README.md
  package.json / package-lock.json / .npmrc / .gitignore
  the base/
    admin (1).html                    local archived reference, ignored, not deployed
    jewellery-website.html            local archived reference, ignored, not deployed
  apps/storefront/
    package.json / vite.config.js / index.html / .env.example
    scripts/prepare.mjs / build.mjs
    src/App.jsx / client.jsx / style.css
    src/utils/enquiry.js / storage.js
    src/catalog/products/            individual ID.json files
    src/catalog/categories.json / collections.json / homepage.json
    src/.generated/                  generated public projection, ignored
    dist/                            generated static output, ignored
  apps/admin/
    package.json / README.md / index.html / vite.config.js
    config.json / config.yml / public/config.yml
    src/cms.jsx / validate-entry.js
    render-server.mjs                password/OAuth gate and protected static server
    worker/index.js / wrangler.toml  legacy Cloudflare handler, tests only
    dist/                            generated CMS output, ignored
  packages/catalog-contract/src/index.js
  scripts/configure-cms.mjs / browser-check.mjs / admin-browser-check.mjs
  tests/core.test.mjs / admin.test.mjs / cms.test.mjs / output.test.mjs / render-admin.test.mjs
  docs/
    FINAL_GUIDE.md / VERIFICATION.md / DEPLOYMENT.md / RENDER_DEPLOYMENT.md / ADMIN_ROUTING.md
    ARCHITECTURE_REVIEW_2026-11-13.md  historical proposal, superseded
    migration/README.md / legacy-products.json
    screenshots/                     synthetic test layouts
```

Tech: pinned React, Vite, Zod, custom vanilla-JS admin dashboard, Decap CMS fallback, Cloudinary integration, jose JWT verification, Node test runner and Playwright/Edge. Root npm lockfile pins transitive installation. Admin bundle is separate from public bundle. No database is used; only the Render admin has a runtime server.

## 2. Run locally

Use Node 22.12 or newer. From D:/Downloads/jwellery_web in PowerShell:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. The real source catalogue is empty until owner-confirmed products are supplied. Original browser-only admin changes are not available to this process: export JSON Backup from the original owner's browser before clearing anything, then compare with docs/migration/legacy-products.json. Preserve that export privately, outside public folders.

Run `npm test` for unit/handler/static-output tests. This builds a synthetic public product and private draft fixture into storefront dist. Run `node scripts/browser-check.mjs` afterward for local Edge UI checks. Those fixture artifacts are NOT a business site and must never be deployed. Rebuild the actual source catalogue before any deployment. `node scripts/admin-browser-check.mjs` checks the bundled Decap login UI using an isolated local test server; the custom dashboard is covered by HTTP/API smoke tests, not a full browser OAuth flow.

## 3. Configure public values

Copy apps/storefront/.env.example to apps/storefront/.env locally. Enter only public values:

- VITE_SITE_URL: real production HTTPS origin, no path/query/credentials or development/private host.
- VITE_WHATSAPP_NUMBER: verified country-code number, digits only, 8–15 digits; no +, spaces or placeholder fallback.
- CLOUDINARY_CLOUD_NAME: approved media cloud name used for URL validation.

Build with `npm run build:storefront`. Missing/invalid production URL or number stops the build. The number format check cannot establish that the number belongs to the business; verify it manually. Never put secrets in VITE_ variables.

For a local build smoke test of the empty source catalogue only:

```powershell
$env:VITE_SITE_URL='https://example.com'
$env:VITE_WHATSAPP_NUMBER='919876543210'
npm run build:storefront
Remove-Item Env:VITE_SITE_URL
Remove-Item Env:VITE_WHATSAPP_NUMBER
```

These are explicit TEST values and are not business configuration. Do not deploy that output. Preview with `npm run preview -w @aurelia/storefront`; verify actual 404 status with a static server/provider, not an SPA development fallback.

## 4. Configure GitHub and admin after separate authorization

Create or select ONE private repository and confirm publication branch. A local Git repository with an origin now exists; remote privacy, branch protection and Render integration remain unverified. No remote was silently created by this work. Recommended identity is an owner-controlled project-only GitHub account, with MFA and offline recovery codes. Avoid granting it access to unrelated repositories. Standard repo OAuth scope is broad; the CMS repository setting does not restrict a stolen token to that repository or content folder.

Edit public placeholders in scripts/configure-cms.mjs: repo, branch, base_url/site_domain, site_url, Cloudinary cloud_name and public api_key. Run `node scripts/configure-cms.mjs`. It regenerates apps/admin/config.json and YAML-compatible config.yml/public/config.yml. Do not hand-edit only one generated copy. Build `npm run build:admin`.

Only after authorization, register a GitHub OAuth app with callback exactly https://YOUR-ADMIN-HOST/callback. Put the client ID/client secret, `ADMIN_PASSWORD` and a random `SESSION_SECRET` of at least 32 characters in Render environment secrets. Never put them in Git. Cloudinary API secret is not used at all.

Set Render admin vars: exact `ADMIN_ORIGIN` and `CMS_ADMIN_ORIGIN`, `OWNER_GITHUB_ID` (numeric), private `GITHUB_REPO`, `CMS_SITE_URL`, `CMS_REPO`, `CMS_BRANCH`, Cloudinary public cloud name/key. The Node server rejects alternate hostnames before serving any asset. The password login page is the first gate; GitHub OAuth completion additionally verifies numeric identity and private-repo push access.

Read RENDER_DEPLOYMENT.md before enabling. Every path, including `/auth`, `/callback`, `/config.yml` and hashed JS, requires the signed session cookie. OAuth state is signed, short-lived and tied to the browser cookie and password session. The callback uses the same admin hostname and exact popup origin/source checks. Disable or independently protect admin preview URLs.

`npm run start:admin` runs the Node server with the required Render variables; local plain HTTP requests intentionally fail the HTTPS origin check. There is no development security bypass. Live login still needs authorized host/OAuth setup.

## 5. Cloudinary and images

The primary dashboard at `/` uploads through the required unsigned `CLOUDINARY_UPLOAD_PRESET` and stores only the resulting Cloudinary URL. The legacy Decap surface at `/cms` can use its registered media library. Either way, enter meaningful alt text, use the first image as primary, and keep original media backups separately from Git. No raw image or Git LFS upload is part of the catalogue workflow. Public build rejects non-HTTPS, wrong cloud and non-image/upload URLs. Never commit an API secret.

Images use reserved dimensions, responsive width transformations and lazy loading below the first main image. Public URLs do not make draft media confidential. Do not delete a shared Cloudinary asset merely because a product was deleted; older live deployments/backups may still reference it. Check real media-library login/upload/selection on the chosen account before launch; that has not been tested here.

## 6. Products and taxonomy

1. Sign in through the Render admin password page, then connect GitHub from the custom dashboard at `/`. The legacy Decap UI remains at `/cms` for advanced recovery edits.
2. Add categories and collections under Catalogue settings first. Their JSON files contain entries lists with stable id, name, slug, description, optional image and published flag. The dashboard creates missing taxonomy entries when a product is saved.
3. In the primary dashboard, add a product by name, category, collection, description, price and images; immutable id, slug and internal SKU are generated behind the scenes and are not shown. Use `/cms` only when an advanced field must be edited directly. Product filename is id.json; title changes do not rename it. Do not change an existing ID or SKU.
4. Keep published false while preparing. Drafts may have no images. Leave unverified optional specifications and price null. Do not infer composition or purity from legacy product names. Prices are nonnegative INR, at most two decimal places.
5. Add Cloudinary images/alt text and real variants with stable id and label. Reorder gallery images. Preview stays inside protected admin and is not a public draft URL.
6. Save. The CMS validates structural data with the shared contract; complete cross-entry/reference validation runs at build. A commit may succeed while the build fails. Inspect build status/error before assuming a change is live.
7. Publish by setting published true only when image and published taxonomy references are valid. Featured/trending/newArrival flags control corresponding homepage sections and are editorial choices, never fabricated sales rankings.

Edit an existing product from Decap, save and wait for a successful storefront deployment. Unpublish by setting published false. Prefer this to deletion to retain recovery history. To delete, use Decap delete and confirm; removed public product URL becomes a genuine 404. No automatic stock tracking or inventory reservation exists.

Reassign/unpublish dependent products before deleting or unpublishing their category/collection. Builds reject broken references. Slugs should remain stable; changing a slug breaks old links unless an intentional redirect is added and tested. No generic homepage redirect disguises missing products.

Homepage settings manage published banners, internal CTA paths and editorial copy/image. Product flags populate sections. Empty optional sections disappear. Collections use published taxonomy entries and product relationships. Replace any inherited sample claims with owner-verified content before making them customer-facing facts.

## 7. Customer workflow and browser storage

Browse/search/filter/sort and open a product URL. Choose a variant when required. Save favourites or add to enquiry. The basket stores product IDs and variant IDs, not prices/product copies or personal information. Remove items before sending one combined WhatsApp enquiry. Product names, actual SKUs, variants and canonical links are encoded as a complete message. Oversized enquiries ask the customer to select fewer products. A redirect is not an order confirmation.

Versioned storage handles malformed data, deleted products and removed variants with notices. Corrupt stored values are not overwritten merely by loading. Disabled storage warns that selections cannot persist. Selections remain local to that browser/device and are not customer accounts.

## 8. Two deployments and automatic publication

Follow RENDER_DEPLOYMENT.md for exact roots, build commands, outputs, environment and watch paths. The static site publishes ONLY apps/storefront/dist, not the repository. The admin web service serves apps/admin/dist only after the password session is valid. Both use the same private repository. Root lockfile/shared-contract changes must trigger both applicable builds; a catalogue save must trigger storefront. There is no third auth deployment and no public admin preview. The storefront host must return 404 for /admin.

Before launch test a real direct CMS commit, build success, published product visibility, draft exclusion, unpublish removal, failed-build retention and independent app triggers. Verify every custom/provider/preview URL and direct asset path rejects anonymous/wrong-owner users. Test password/session expiry separately from GitHub grant revocation. No live deployment tests were authorized here.

## 9. Failure recovery, backup and operations

When deployment fails, keep the last successful site live, inspect the file/field error, fix in CMS/Git or revert the offending commit and rebuild. Do not force-push over owner edits. Conflicting edits require refresh and deliberate merge; preserve unsaved text privately before retry. Emergency provider rollback restores service, then reconcile Git so the next build does not reintroduce the defect.

Keep an independent private clone/bundle of Git history, original Cloudinary media exports plus delivery-ID manifest, and nonsecret provider settings. Git URLs do not back up images; Git history on the same provider is not an independent backup. Agree backup interval, asset retention and recovery window with owner. Test restoring deleted JSON and media before relying on this plan. Never put tokens/recovery codes into Git.

If authentication is compromised, revoke the GitHub OAuth grant, remove unauthorized repository access, rotate `ADMIN_PASSWORD`, `SESSION_SECRET` and the GitHub OAuth client secret, then redeploy. Rotating the password or session secret invalidates existing admin sessions. Clear CMS browser storage. Logout alone does not revoke a bearer token. Preserve offline MFA recovery and owner-controlled email. The stateless admin server has no global consumed-state database; short-lived browser state and GitHub single-use codes reduce replay risk. Concurrent login popups can invalidate earlier attempts; close all and retry once.

Monitor build quotas and Cloudinary usage. Free-tier eligibility is not a capacity/SLA guarantee. No paid purchase is authorized. Troubleshooting: empty public catalogue may be intentional/unpublished; invalid CMS save needs required SKU/reference/alt fields; wrong-cloud URLs fail; denied admin requests need correct `ADMIN_ORIGIN`, session cookie and GitHub owner configuration; a persistent OAuth popup needs an active admin session and popup permission. Provider outage requires retry or rollback, not an invented success notification.

Known limitations and launch blockers: residual upstream dependency advisories; genuine product content/images/number missing; external CMS/media workflows and all deployed security/integration checks pending; large Decap admin bundle inherited from its standard app; one-owner Git scope exposure; full catalogue rebuild latency; public draft-media URL visibility. Future improvements should follow measured needs: modular Decap bundle, broader browser tests, automated recovery drills and a reviewed repository-scoped GitHub App adapter only if explicitly approved. Do not add databases or a third deployment as a shortcut.

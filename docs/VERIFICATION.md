# Local verification evidence

Date: 17 November 2026. The owner configured Render storefront and admin deployments. This file records local checks only; live OAuth, token revocation and commit-to-deploy were not executed here.

## Executed

- Local checks ran on Node v26.13.0, npm 12.2.2; Render remains pinned to Node 22.
- Pinned npm workspace dependencies installed. Clean `npm ci --ignore-scripts` completed from the lockfile; subsequent tests/builds ran successfully. `.npmrc` records legacy peer resolution for this CMS dependency tree.
- Latest `npm test`: **14 passed, zero failed**. Covers product schema/unknown fields/missing data/date/price/image/variant rejection; `oldPrice`/`stock`/`badge`/review parity; IDs/slugs/SKUs uniqueness; category integrity; draft projection; WhatsApp encoding/configuration/variant validation; storage corruption/removal/quota; CMS config and shared validator; protected direct assets/alternate hosts; password login, dashboard root, `/cms` fallback, `/api/config` and `/api/validate`; RS256 JWT identity/issuer/audience/expiry; state roundtrip and malformed callback; wrong GitHub owner/missing push permission/provider error; full synthetic production generation and draft-canary exclusion from every output artifact.
- Source catalogue validated with `validateCatalog(raw,'dowxzfye6')` and `projectPublished`: 12 products, 7 categories, 11 collections, 3 banners and 4 reviews. No legacy fixture or Unsplash references remain in `apps/storefront/src/catalog`.
- Cloudinary migration executed through the configured unsigned preset: 25 unique images uploaded under `aurelia/catalogue/...`; generated public URLs use `https://res.cloudinary.com/dowxzfye6/image/upload/...`.
- `npm run build:storefront` succeeded with the owner's source catalogue and explicit `VITE_SITE_URL`, `VITE_WHATSAPP_NUMBER` and `CLOUDINARY_CLOUD_NAME` values. It rendered 38 static routes and 12 product directories, with no draft identifiers or source maps.
- `npm run build:admin` succeeded with the custom dashboard, Cloudinary upload controls and the legacy Decap fallback. Upstream eval/module-directive and large-bundle warnings remain from the standard Decap bundle.
- `node --check apps/admin/public/dashboard.js` and `node --check apps/admin/render-server.mjs` passed.
- `npm run check -w @aurelia/admin`: Wrangler **dry-run succeeded**, packaging one Worker with an ASSETS binding. No deploy performed. The Render start command does not use this Worker path.
- Historical: `node scripts/browser-check.mjs` passed in headless Microsoft Edge on a synthetic fixture: hydration with no page errors, wishlist, enquiry add/persistence/reload/removal, search and history navigation, 390/768/1440px horizontal-overflow checks, reduced-motion layout, mobile-menu toggle and local HTTP 404 status.
- Historical: `node scripts/admin-browser-check.mjs` passed for the bundled Decap mount and login UI, not owner authentication. The custom dashboard was HTTP-smoke-tested before the current upload and catalogue changes.

## Exact limitations

- The dashboard browser flow was not rerun after automatic Cloudinary upload and fixture-fallback removal. Local admin HTTP tests cover routing, auth and validation, not image selection in the owner's Cloudinary account.
- Product HTML/metadata were verified on the synthetic fixture. The real source-catalogue build succeeded, but no production SEO crawl was performed.
- One migrated product image source was unavailable; fallback imagery was used for the homepage editorial and `crown-star-diamond-ring` images.

The last clean installation reported **16 dependency vulnerabilities (2 low, 7 moderate, 7 high)** in the installed tree. Direct Zod was updated to 4.6.7, unused direct YAML removed and trim override added. Residual advisories include upstream Decap/editor/parser/util dependencies; no forced major transitive overrides or downgrade of Decap were performed. Audit counts can change with registry data. Resolve/review residual advisories before launch.

## Not executed / production launch gates

- Real GitHub OAuth login, wrong-user live login, revoked grant and repository permission changes.
- Live deployed password/origin gate, session expiry, forged-header requests on deployed assets and provider preview URLs.
- Real dashboard image upload in the owner's Cloudinary account, gallery reorder and asset-rights validation.
- Real dashboard Git CRUD, browser OAuth popup, category/collection/banner/review editing, publishing and Git conflict/error handling. Real Decap fallback CRUD and preview edits.
- Git repository privacy/branch protection and a real commit-to-Render integration.
- Real commit-triggered independent deployments, last-good deployment retention, product visibility after deployment, live refresh/404 behaviour.
- All gallery/variant/share interactions across real mobile devices and desktop; deep keyboard/focus audit and accessibility certification.
- Live backup restoration of deleted Git records and independent media exports.
- Full scale/performance benchmarks, production SEO crawl or rich-result certification.

The source is a locally implemented platform with tests and configuration, not a certified production service. Verify owner login, denied identities, token revocation, direct-host bypass, Cloudinary and commit-to-deploy before claiming production readiness. No secrets belong in chat or source. See FINAL_GUIDE.md and DEPLOYMENT.md for setup/recovery and approval boundaries.

# Local verification evidence

Date: 17 November 2026. No production deployment or account setup was authorized or performed.

## Executed

- Local checks ran on Node v26.13.0, npm 12.2.2; Render remains pinned to Node 22. A local Git repository with an origin is now present. Remote privacy, branch protection, CI and deployment integration were not verified. No external/private remote was created by this work.
- Pinned npm workspace dependencies installed. Clean `npm ci --ignore-scripts` completed from the lockfile; subsequent tests/builds ran successfully. `.npmrc` records legacy peer resolution for this CMS dependency tree.
- Latest `npm test`: **15 passed, zero failed**. Covers product schema/unknown fields/missing data/date/price/image/variant rejection; `oldPrice`/`stock`/`badge`/review parity; IDs/slugs/SKUs uniqueness; category integrity; draft projection; WhatsApp encoding/configuration/variant validation; storage corruption/removal/quota; CMS config and shared validator; protected direct assets/alternate hosts; password login, dashboard root, `/cms` fallback, `/api/config` and `/api/validate`; RS256 JWT identity/issuer/audience/expiry; state roundtrip and malformed callback; wrong GitHub owner/missing push permission/provider error; full synthetic production generation and draft-canary exclusion from every output artifact.
- Synthetic build rendered actual product HTML, metadata/canonical/OG/JSON-LD, sitemap and 404 artifact. Scan proved private canary ID/SKU/name absent from all generated files and no source maps emitted.
- `npm run build:admin` succeeded with the custom dashboard assets, protected demo catalogue and the legacy Decap fallback. Upstream eval/module-directive and large-bundle warnings remain from the standard Decap bundle; see admin-build.log in the working directory (ignored by Git).
- `npm run build:storefront` succeeded with explicit test-only `VITE_SITE_URL`, `VITE_WHATSAPP_NUMBER` and `CLOUDINARY_CLOUD_NAME` values after the review/old-price/badge changes.
- Local admin HTTP smoke test passed with a fixture password and origin: login, dashboard root, `/api/config`, protected `demo-catalog.json` and `/api/validate`. This did not perform live GitHub OAuth or a real commit.
- Local headless Chromium check passed against a self-signed HTTPS fixture: password login, 12 demo product cards, no visible SKU/ID inputs, working tabs, read-only WhatsApp setting, no page/console errors and no 1440px horizontal overflow. An external Unsplash demo image failed to load in the sandbox; the local placeholder path was not affected. This was not a deployed OAuth/Git write test.
- `npm run check -w @aurelia/admin`: Wrangler **dry-run succeeded**, packaging one Worker with ASSETS binding and configured run_worker_first. No deploy performed. Initial sandbox log-directory access failed; approved local dry-run succeeded afterward.
- `node scripts/browser-check.mjs` passed in headless Microsoft Edge on the synthetic build: hydration with no page errors, wishlist, enquiry add/persistence/reload/removal, search and history navigation, 390/768/1440px horizontal-overflow checks, reduced-motion layout, mobile-menu toggle and local HTTP 404 status. Screenshots are synthetic fixture layouts; external images were intentionally blocked. Mobile screenshot inspected and legacy opacity rule corrected; browser suite reran successfully after that fix.
- Historical: `node scripts/admin-browser-check.mjs` passed for the bundled Decap mount and login UI, not owner authentication. The custom dashboard was HTTP-smoke-tested but not run through a full browser automation flow.
- Source-catalogue storefront build also checked with explicit test-only site/phone shell values. The final local source catalogue remains empty. Dist is not configured for production and must be rebuilt with verified owner values before separately approved deployment.

## Exact limitations

The browser-check script was subsequently extended for required-variant selection and gallery controls; that final extension was **not rerun** because the combined privileged final-check command was rejected at the permission step. The earlier browser checks above were executed. Latest filesystem-only tests and admin build were rerun successfully. Do not describe the unexecuted browser extension as passed.

The last clean installation reported **16 dependency vulnerabilities (2 low, 7 moderate, 7 high)** in the installed tree. Direct Zod was updated to 4.6.7, unused direct YAML removed and trim override added. Residual advisories include upstream Decap/editor/parser/util dependencies; no forced major transitive overrides or downgrade of Decap were performed. Audit counts can change with registry data. Resolve/review residual advisories before launch. Standard Decap app includes unused provider/editor modules (including Turbo packages as upstream dependencies); no Turbo backend/service is configured or used.

## Not executed / production launch gates

- Real GitHub OAuth login, wrong-user live login, revoked grant and repository permission changes.
- Live deployed password/origin gate, session expiry, forged-header requests on deployed assets, provider/version/preview URLs and DNS routing.
- Actual Cloudinary login/upload/browse/select, galleries and asset-rights validation in the owner's account.
- Real dashboard Git CRUD, browser OAuth popup, Cloudinary upload, category/collection/banner/review editing, publishing and Git conflict/error handling. Real Decap fallback CRUD and preview edits.
- Git repository privacy/branch protection and a real commit-to-Render integration.
- Real commit-triggered independent deployments, last-good deployment retention, product visibility after deployment, live refresh/404 behaviour.
- All gallery/variant/share interactions across real mobile devices and desktop; deep keyboard/focus audit and accessibility certification.
- Live backup restoration of deleted Git records and independent media exports. There is no real repo/media account to restore.
- Full scale/performance benchmarks, production SEO crawl or rich-result certification.

The source is a locally implemented platform with tests and configuration templates, not a launched or certified production service. Genuine product SKUs/images/specifications, business number, a verified private repository, domains, owner identity and authorized service setup are still required. No secrets belong in chat or source. See FINAL_GUIDE.md and DEPLOYMENT.md for setup/recovery and separate-approval boundaries.

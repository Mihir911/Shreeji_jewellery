# Two deployment configuration templates

No deployment has been run or verified here. One private GitHub repository is required. A local Git repository with an origin now exists, but remote privacy, branch protection and deployment integration are not verified. Do not publish original HTML, archives, PDF, tests or raw catalogue directories.

The current deployment target is Render. See RENDER_DEPLOYMENT.md for exact service settings, environment variables, commands and verification.

## 1. Storefront: Render Static Site

- Repository: the single private project repository; publication branch main after confirming it exists.
- Root directory: repository root (shared npm workspace install needs root lockfile).
- Install: npm ci. Build: npm run build:storefront. Publish: apps/storefront/dist.
- Public env: VITE_SITE_URL, VITE_WHATSAPP_NUMBER. Validation env: CLOUDINARY_CLOUD_NAME (public cloud identifier, not API secret).
- Build watch paths: apps/storefront/**, packages/catalog-contract/**, package.json, package-lock.json, .npmrc. Include any future shared build config.
- Native Git integration rebuilds after direct CMS catalogue commits. Do not ignore catalogue paths. Atomic deployment must preserve previous successful output on failure; test with a deliberately invalid staging commit before production.
- Top-level 404.html intentionally disables SPA fallback. Verify unknown URL returns 404 and /products/slug/ resolves its index.html after refresh. No wildcard SPA rewrite. The public host must return 404 for /admin.
- Never deploy the synthetic fixture output left by npm test. Build again from the source catalogue with verified production configuration.

## 2. Admin: Render Node Web Service

- Same repository, root installation. Build command: npm ci && CMS_REQUIRED=1 node scripts/configure-cms.mjs && npm run build:admin. Start command: node apps/admin/render-server.mjs. Health path: /health.
- Public env: exact ADMIN_ORIGIN and CMS_ADMIN_ORIGIN, CMS_SITE_URL, CMS_REPO, CMS_BRANCH, numeric OWNER_GITHUB_ID, private GITHUB_REPO, public Cloudinary cloud name/key, required CLOUDINARY_UPLOAD_PRESET for dashboard uploads and optional STORE_WHATSAPP_NUMBER. Secrets: ADMIN_PASSWORD, SESSION_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.
- The password gate protects every route, including /auth, /callback, /config.yml, /api/config and hashed/dashboard assets. Exact ADMIN_ORIGIN rejects alternate hostnames. GitHub OAuth additionally verifies the numeric owner and private-repo push permission. `/` serves the custom dashboard; `/cms` remains the protected Decap fallback.
- GitHub OAuth application callback must exactly match ADMIN_ORIGIN/callback. Disable admin preview deployments unless they are also protected.
- Keep provider request/trace logs from collecting callback query strings, credentials or response tokens; application code does not log secrets. Do not turn on request logging without redaction review.

These are actionable provider settings, not verified Git integration. Actual catalogue-triggered builds, failure retention, branch selection, direct URL protection, OAuth popup and revoked sessions require authorized staging configuration. Root dependency changes intentionally rebuild both deployments. Service build queues/quotas remain shared constraints. No CI token or deployment secret is stored in this repository.

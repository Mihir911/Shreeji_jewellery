# Integrated Aurelia admin

One Render Node Web Service. `render-server.mjs` serves the password login page, GitHub OAuth callback, protected catalogue dashboard and the legacy Decap build from one process. It is not publicly readable without a session.

The primary admin at `/` is the dark-gold dashboard modelled on the archived owner design. It hides immutable product IDs, slugs, SKUs and image URL fields, loads the Git catalogue, validates candidate changes through the shared catalogue contract, and commits product, banner and review edits to the private repository. GitHub writes use the owner's OAuth token, which is held in browser memory only and is never logged, stored or sent to the admin server. Product and banner images are uploaded through the configured unsigned Cloudinary preset; the resulting URLs are written to the Git catalogue.

`/cms` remains available as the legacy Decap surface for advanced fields such as variants, SEO metadata and direct media-library selection. The main dashboard does not link to it and never displays SKU or ID inputs.

Every route, including `/auth`, `/callback`, `/config.yml`, `/api/config` and hashed JS assets, requires an exact `ADMIN_ORIGIN` host and a signed session cookie. The password is supplied only through Render's `ADMIN_PASSWORD` secret. OAuth completion additionally verifies the numeric GitHub owner ID and private-repository push permission.

Build from root: `npm run build:admin`. Start locally with the required environment: `npm run start:admin`. Local plain HTTP requests are rejected by the HTTPS origin check; tests use an isolated host header and a fixture password.

Set public CMS placeholders through environment variables before building: `CMS_ADMIN_ORIGIN`, `CMS_SITE_URL`, `CMS_REPO`, `CMS_BRANCH`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`. `node scripts/configure-cms.mjs` regenerates the tracked CMS config files. Required dashboard values are `CLOUDINARY_UPLOAD_PRESET` for unsigned browser uploads; `STORE_WHATSAPP_NUMBER` is optional for the read-only settings display. Repository is private; branch must match the actual publication branch. Do not supply the Cloudinary API secret.

Render configuration and deployment checks are in ../../docs/RENDER_DEPLOYMENT.md. The legacy Cloudflare Worker files remain for historical handler tests only; the Render start command does not use Wrangler, `ASSETS`, or Cloudflare Access.

GitHub OAuth application callback must exactly match ADMIN_ORIGIN/callback. Standard repo scope is broad across accessible repositories, not folder/repository-limited. Use a project-only owner identity, MFA, least collaborator access, offline recovery and a private repository. Gateway logout does not revoke GitHub grants. Direct repo writers bypass CMS field validation; builds are authoritative.

A dashboard save notification means commit saved, never deployment completed. Check storefront build status before telling customers content is live. Conflicts require refreshing and merging edits; do not force overwrite. Invalid data can commit but will block build and preserve the last good deployment.

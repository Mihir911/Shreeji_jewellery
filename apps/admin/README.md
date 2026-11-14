# Integrated Aurelia admin

One Render Node Web Service. `render-server.mjs` serves the built Decap admin, a password login page, GitHub OAuth and protected static assets from one process. It is not a separate auth deployment and it is not publicly readable without a session.

Every route, including `/auth`, `/callback`, `/config.yml` and hashed JS assets, requires an exact `ADMIN_ORIGIN` host and a signed session cookie. The password is supplied only through Render's `ADMIN_PASSWORD` secret. OAuth completion additionally verifies the numeric GitHub owner ID and private-repository push permission.

Build from root: `npm run build:admin`. Start locally with the required environment: `npm run start:admin`. Local plain HTTP requests are rejected by the HTTPS origin check; tests use an isolated host header and a fixture password.

Set public CMS placeholders through environment variables before building: `CMS_ADMIN_ORIGIN`, `CMS_SITE_URL`, `CMS_REPO`, `CMS_BRANCH`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`. `node scripts/configure-cms.mjs` regenerates the tracked CMS config files. Repository is private; branch must match actual publication branch. Do not supply the Cloudinary API secret.

Render configuration and deployment checks are in ../../docs/RENDER_DEPLOYMENT.md. The legacy Cloudflare Worker files remain for historical handler tests only; the Render start command does not use Wrangler, `ASSETS`, or Cloudflare Access.

GitHub OAuth application callback must exactly match ADMIN_ORIGIN/callback. Standard repo scope is broad across accessible repositories, not folder/repository-limited. Use a project-only owner identity, MFA, least collaborator access, offline recovery and a private repository. Gateway logout does not revoke GitHub grants. Direct repo writers bypass CMS field validation; builds are authoritative.

Native CMS save notification means commit saved, never deployment completed. Check storefront build status before telling customers content is live. Conflicts require refreshing and merging edits; do not force overwrite. Invalid data can commit but will block build and preserve the last good deployment.

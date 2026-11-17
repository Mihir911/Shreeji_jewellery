# Render deployment (two services)

This repository now supports exactly two Render deployments:

1. `aurelia-storefront` — public static site. Publishes `apps/storefront/dist`.
2. `aurelia-admin` — private Node web service. Runs `apps/admin/render-server.mjs`, serves the custom protected dashboard and OAuth callback, and retains the legacy Decap build at `/cms` for advanced recovery edits.

The admin is a separate hostname. The storefront build contains no admin files and no `/admin` route. Render static sites return 404 for `/admin` because no SPA rewrite is configured.

## 1. Push the private repository

Commit the repository and push it to the private GitHub repository. Render needs the root lockfile because both services use the npm workspace.

## 2. Create the services

Use the Render Blueprint from the repository root (`render.yaml`), or create the services manually with the settings below.

### Storefront — Static Site

| Setting           | Value                                |
| ----------------- | ------------------------------------ |
| Type              | Web Service / Static Site            |
| Runtime           | Static                               |
| Root directory    | repository root                      |
| Build command     | `npm ci && npm run build:storefront` |
| Publish directory | `apps/storefront/dist`               |
| Health check      | none                                 |

Environment:

```text
NODE_VERSION=22
VITE_SITE_URL=https://your-storefront-host
VITE_WHATSAPP_NUMBER=<verified international number, digits only>
CLOUDINARY_CLOUD_NAME=<public cloud name>
```

`VITE_SITE_URL` is compiled into canonical links, Open Graph metadata, the sitemap and WhatsApp product links. Deploy once, copy the real URL, set it, then redeploy. A later custom domain also requires a redeploy.

Do not add a rewrite from `/*` to `index.html`. Product and collection pages are real static directories; unknown paths and `/admin` must remain 404.

### Admin — Node Web Service

| Setting           | Value                                                             |
| ----------------- | ----------------------------------------------------------------- |
| Type              | Web Service                                                       |
| Runtime           | Node                                                              |
| Root directory    | repository root                                                   |
| Build command     | `npm ci && CMS_REQUIRED=1 node scripts/configure-cms.mjs && npm run build:admin` |
| Start command     | `node apps/admin/render-server.mjs`                               |
| Health check path | `/health`                                                         |

Environment:

```text
NODE_VERSION=22
ADMIN_SESSION_HOURS=12
ADMIN_ORIGIN=https://your-admin-host
ADMIN_PASSWORD=<the administrator password>
SESSION_SECRET=<random value of at least 32 characters>
GITHUB_CLIENT_ID=<GitHub OAuth app client ID>
GITHUB_CLIENT_SECRET=<GitHub OAuth app client secret>
OWNER_GITHUB_ID=<numeric GitHub account ID>
GITHUB_REPO=<owner/private-repository>
CMS_ADMIN_ORIGIN=https://your-admin-host
CMS_SITE_URL=https://your-storefront-host
CMS_REPO=<owner/private-repository>
CMS_BRANCH=main
CLOUDINARY_CLOUD_NAME=<public cloud name>
CLOUDINARY_API_KEY=<Cloudinary public API key>
CLOUDINARY_UPLOAD_PRESET=<unsigned upload preset>
STORE_WHATSAPP_NUMBER=<verified international number, digits only>
```

`ADMIN_PASSWORD`, `SESSION_SECRET`, the GitHub OAuth secret and the GitHub client ID/secret are secrets. Enter them in Render's environment/secret UI; never commit them. The Cloudinary API key is the public browser key used by the media library, not the API secret. `CLOUDINARY_UPLOAD_PRESET` is required for automatic dashboard image uploads; without it, uploads are unavailable. Restrict the preset to image formats, a reasonable size limit and the `aurelia/catalogue` asset folder. `STORE_WHATSAPP_NUMBER` is optional and only populates the dashboard's read-only settings display.

`ADMIN_ORIGIN`, `CMS_ADMIN_ORIGIN` and the GitHub OAuth callback must use the same admin hostname:

```text
GitHub OAuth application callback URL:
https://your-admin-host/callback
```

Create the GitHub OAuth app only in the owner's GitHub account. The app must point at the private repository; the server then verifies the signed-in numeric account ID and private-repository push permission on every OAuth completion.

### Generate the deployment secret

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Paste the output into `SESSION_SECRET` in Render. Do not store it in the repository.

## 3. Deploy order

1. Deploy the storefront once with a valid `VITE_SITE_URL`.
2. Copy the actual storefront URL and, if needed, update `VITE_SITE_URL`; redeploy.
3. Set the admin service's `ADMIN_ORIGIN` and `CMS_ADMIN_ORIGIN` to the final admin URL.
4. Set `CMS_SITE_URL` to the final storefront URL.
5. Set the GitHub OAuth app's callback to `https://your-admin-host/callback`.
6. Redeploy the admin so `scripts/configure-cms.mjs` bakes the correct CMS URLs into the build.
7. Open the admin URL. The password page must appear before any admin asset, config or dashboard code is served. After login, `/` opens the custom dashboard; `/cms` remains the optional Decap fallback.

## 4. Required checks

Run these after deployment:

```bash
# Storefront: must be 404, not the admin panel
curl -I https://your-storefront-host/admin

# Admin: must redirect to /login
curl -I https://your-admin-host/

# Dashboard asset: must also redirect, not return JavaScript
curl -I https://your-admin-host/dashboard.js

# Health endpoint: publicly returns ok
curl https://your-admin-host/health
```

Then verify in a browser:

- The admin URL asks for the password.
- A wrong password is rejected.
- The correct password opens the custom dashboard.
- The dashboard hides SKU/ID and image URL fields, loads the Git catalogue after GitHub connection, and shows a connect action when no token is present.
- `/cms` remains protected and accepts the same session if advanced Decap editing is retained.
- The storefront `/admin` URL remains 404.
- The admin is unreachable through any alternate hostname that is not `ADMIN_ORIGIN`.
- The GitHub owner can log in and an unrelated GitHub identity is rejected.
- The dashboard can fetch `/api/config`, validate a candidate catalogue through `/api/validate`, and commit a test change only if the owner wants to test production writes.
- A real product save reaches Git only after cloud validation; deploy success is a separate check.

## 5. Security notes

- This admin uses an application password gate, not Cloudflare Access. The gate is rate-limited to five failures per IP per 15 minutes and sessions are signed, `HttpOnly`, `Secure`, `SameSite=Lax` cookies. Changing `ADMIN_PASSWORD` invalidates existing sessions because the session proof includes it. Rotating `SESSION_SECRET` also signs everyone out.
- The password is stored only in Render's secret environment. It is not in Git, HTML, browser bundles or docs.
- `CLOUDINARY_UPLOAD_PRESET` is an unsigned browser preset and therefore public. Restrict its allowed formats, maximum size and upload folder in Cloudinary, and rotate it if abused. Leave it unset to disable dashboard image uploads.
- A password-only gate is weaker than an identity-aware proxy with MFA. Use a long, unique password and keep the repository private.
- Render free web services spin down. The first admin request after idle can take a while. Use a paid instance for reliable CMS sessions if needed.
- Preview deployments for the admin are denied unless their hostname exactly equals `ADMIN_ORIGIN`; use the production admin URL for CMS work. Disable admin previews if Render creates them automatically.
- GitHub OAuth logout does not revoke a GitHub token. Revoke the application grant in GitHub to fully invalidate it.

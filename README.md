# Shreeji Jewellers

One repository, one production Node process. Express serves the React storefront, the React admin dashboard and the API; MongoDB is the catalogue source of truth and Cloudinary hosts product images.

## Structure

- `client/` — React/Vite storefront, development port `5173`
- `admin/` — React/Vite admin dashboard, development port `5174`
- `server/` — Express API, sessions, catalogue validation and production static hosting, port `4000`
- `oldBase/` — private local archive and migration input; never deploy or use it as a live write path

The production build writes the storefront to `server/public/client` and the admin to `server/public/admin`. `npm start` serves all three applications from the API process.

## Requirements

- Node.js `22.12` or newer and npm
- A MongoDB database that supports transactions (Atlas or a replica set)
- A Cloudinary unsigned upload preset and cloud name
- A bcrypt hash of the admin password

Catalogue replacement is atomic and requires MongoDB transactions. A standalone `mongod` without replica-set support is not accepted for writes; there is no unsafe fallback that can leave a partial catalogue.

## Local setup

```sh
npm ci
cp server/.env.example server/.env
cp client/.env.example client/.env
cp admin/.env.example admin/.env
npm run dev
```

Fill `server/.env` with local values. Never commit real environment files. Generate a password hash without printing the password itself:

```sh
node -e "import('bcryptjs').then(({default:b})=>console.log(b.hashSync(process.argv[1],12)))" 'your-local-admin-password'
```

Store the output in `ADMIN_PASSWORD_HASH`.

### Local preview without MongoDB

For local UI work without a database, set `PREVIEW_FROM_SNAPSHOT=true` and leave `MONGODB_URI` empty. Generate the ignored preview snapshot from the private archive:

```sh
npm run preview:snapshot
```

The API serves the snapshot only in this local preview mode. Tests use `server/test/fixtures/catalog.json` when the generated snapshot is absent, so a clean clone can run the suite. Override the file with `CATALOGUE_PREVIEW_FILE` if needed.

## Environment

`server/.env.example` documents the API settings. Important production values:

- `NODE_ENV=production`
- `PUBLIC_ORIGIN=https://your-public-host` with HTTPS
- `PUBLIC_SITE_URL=https://your-public-host` for canonical links and `sitemap.xml`
- `MONGODB_URI` and `MONGODB_DB`
- `ADMIN_PASSWORD_HASH`
- `ALLOWED_ORIGINS` — comma-separated exact origins only, no paths
- `TRUST_PROXY=1` when exactly one trusted reverse proxy is in front of Express
- `PREVIEW_FROM_SNAPSHOT=false`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`
- `STORE_WHATSAPP_NUMBER` — international digits only, no `+` or spaces

`ALLOW_ANY_ORIGIN` is local-only and is ignored in production. Browser values under `client/.env` and `admin/.env` are public and contain only the API origin.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run API, storefront and admin together |
| `npm run build` | Install, then build both Vite apps into `server/public` |
| `npm start` | Start the production Express server |
| `npm test` | Run server contract, validation and API tests |
| `npm run migrate` | Validate the private archive catalogue and replace MongoDB contents |
| `npm run preview:snapshot` | Write the local ignored preview snapshot |

## API and behaviour

- Public reads: `GET /api/health`, `/api/readyz`, `/api/catalogue`, `/api/public-config`
- Admin session: `POST /api/login`, `POST /api/logout`, `GET /api/session`
- Admin catalogue: `GET /api/admin/catalogue`, `POST /api/admin/catalogue`, `GET /api/admin/config`
- Errors use `application/problem+json` with a request ID
- Admin and API responses are `Cache-Control: no-store`; admin pages are `noindex`
- Mutating API requests require an allowed `Origin`
- Admin writes require an HttpOnly, SameSite session cookie stored in MongoDB
- Catalogue writes send the loaded `revision`; a stale revision returns `409` and must be reloaded
- Logout is POST-only; page navigation never mutates the session
- `/api/health` is liveness; `/api/readyz` reports database/password readiness

## Render deployment

Use a Web Service with:

- Root directory: repository root
- Build command: `npm run build`
- Start command: `npm start`
- Health check path: `/api/health`

Set the production environment variables in the provider's secret storage. Do not put MongoDB credentials or the admin hash in source, chat or browser configuration. MongoDB must be a transaction-capable deployment.

## Other Node hosts

The app needs Node 22.12+ and a process that runs `npm start`. On a host such as GoDaddy, select Node 22 in the hosting panel, install dependencies once, run `npm run build`, then start the server with `npm start` and configure the domain to proxy to port `4000`. Confirm that the host provides environment-variable storage and a persistent Node process before deployment. Do not use a static-only host for the API.

## Verification

Run before handing off:

```sh
npm test
NODE_ENV=production npm run build
```

Production-like smoke checks should cover `/`, `/shop/`, `/admin/`, admin assets, `/api/health`, `/api/readyz`, login/logout, stale-revision conflicts, draft exclusion and Cloudinary URLs. External deployment, DNS and provider changes require separate approval.

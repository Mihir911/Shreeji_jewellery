# Aurelia

React jewellery discovery and WhatsApp enquiries, with Git JSON content and a separate protected admin. One intended PRIVATE repository, exactly two Render deployment configurations: a static storefront and ONE protected Node admin service containing the password gate, GitHub OAuth, the custom design-matched dashboard, optional Decap fallback and asset delivery. There is no database, customer account, checkout, payment or order flow.

The source catalogue currently contains 12 published products, 7 categories, 11 collections and 3 banners. Catalogue images are Cloudinary-hosted; Git remains the catalogue source of truth. See `docs/migration/README.md` for the migration record and `docs/VERIFICATION.md` for executed checks.

## Repository layout

```text
.
├── apps/
│   ├── storefront/          React/Vite customer site and catalogue generation
│   └── admin/               Protected dashboard, optional Decap fallback, OAuth and static server
├── packages/
│   └── catalog-contract/    Shared Zod catalogue schema and projections
├── scripts/                 Build, configuration and browser-check helpers
├── tests/                   Node test suite
├── docs/                    Architecture, deployment and verification notes
├── the base/                Local-only original HTML references, ignored by Git
├── AGENTS.md                Project instructions and boundaries
├── agent.md                 Original project audit
├── arch.md                  Proposed architecture
└── README.md
```

`the base/` is a local archive of the two original HTML files. It is deliberately ignored in `.gitignore`, excluded from both builds and not part of the published repository. No build reads `the base/`; the source catalogue is committed JSON.

## Local commands (repository root)

```powershell
npm ci
npm run dev
npm test
node scripts/browser-check.mjs
npm run build:admin
npm run start:admin
npm run check -w @aurelia/admin
```

`npm run dev` serves the source catalogue at `http://127.0.0.1:5173/`. `npm run build:storefront` always uses the committed source catalogue.

Browser checks require Microsoft Edge. Run them after `npm test`, which generates a synthetic catalogue build. Tests never publish products; their output is a fixture, not a deployable business catalogue. Rebuild with the source catalogue before any separately authorized deployment.

## Environment

Local values belong in `apps/storefront/.env`, which is ignored by Git:

```text
VITE_SITE_URL=https://www.example.com
VITE_WHATSAPP_NUMBER=1234567890
CLOUDINARY_CLOUD_NAME=
```

Admin deployment values belong in Render environment storage; ignored local copies may use `aurelia-admin.env`. The dashboard requires `CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_UPLOAD_PRESET` for automatic unsigned image uploads. Never add `CLOUDINARY_API_SECRET`.

`VITE_WHATSAPP_NUMBER` is the public business number in international digits only (no `+`, spaces or leading zero). `VITE_SITE_URL` must be the production HTTPS origin. Invalid production values fail the build; there is no fabricated fallback number.

Copy the template before a local build:

```powershell
Copy-Item apps/storefront/.env.example apps/storefront/.env
```

Never commit `.env` or provider secrets. Admin secrets, including `ADMIN_PASSWORD` and `SESSION_SECRET`, stay in Render environment secret storage. The admin password is never written to source.

## Repository hygiene

`.gitignore` excludes local and generated material, including `node_modules/`, `.env` files (except `.env.example`), `.dev.vars`, provider state, build output, generated catalogues, logs, test artefacts, screenshots, editor/OS files and `the base/`.

Private or generated content must not be added with force. The source catalogue in `apps/storefront/src/catalog/`, the shared contract, tests, documentation and generated CMS configuration files remain tracked.

## Status

See `arch.md`, `docs/RENDER_DEPLOYMENT.md`, `docs/DEPLOYMENT.md`, `docs/FINAL_GUIDE.md` and `docs/VERIFICATION.md`. The owner has configured storefront and admin deployments; live end-to-end verification of OAuth, Cloudinary recovery and commit-to-deploy remains separately tracked.

The primary admin at `/` is the custom dashboard modelled on `the base/admin (1).html`. It hides SKU/ID fields, reads the Git catalogue, validates through the shared contract and uploads images through the configured unsigned Cloudinary preset. The legacy Decap surface remains at `/cms` for advanced recovery edits; it is not linked from the dashboard.

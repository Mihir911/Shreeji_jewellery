# Aurelia

React jewellery discovery and WhatsApp enquiries, with Git JSON content and a separate protected admin. One intended PRIVATE repository, exactly two Render deployment configurations: a static storefront and ONE protected Node admin service containing the password gate, GitHub OAuth, the custom design-matched dashboard, optional Decap fallback and asset delivery. There is no database, customer account, checkout, payment or order flow.

Real products are intentionally absent from the production catalogue. The local demo catalogue uses archived sample content without authentic SKUs or Cloudinary photographs. See `docs/DEMO_PREVIEW.md` and `docs/migration/README.md` before migrating browser-only owner changes.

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
├── docs/                    Architecture, deployment, demo and verification notes
├── the base/                Local-only original HTML references, ignored by Git
├── AGENTS.md                Project instructions and boundaries
├── agent.md                 Original project audit
├── arch.md                  Proposed architecture
└── README.md
```

`the base/` is a local archive of the two original HTML files. It is deliberately ignored in `.gitignore`, excluded from both builds and not part of the published repository. The local demo generator reads `the base/jewellery-website.html`; a fresh clone without that private archive cannot generate the demo catalogue.

## Local commands (repository root)

```powershell
npm ci
npm run dev
npm run dev:empty -w @aurelia/storefront
npm test
node scripts/browser-check.mjs
npm run build:admin
npm run start:admin
npm run check -w @aurelia/admin
```

`npm run dev` launches the labelled demo catalogue for local viewing at `http://127.0.0.1:5173/`. Use `npm run dev:empty -w @aurelia/storefront` to serve the real, intentionally empty production catalogue. `npm run build:storefront` always uses the source catalogue and never imports demo data.

Browser checks require Microsoft Edge. Run them after `npm test`, which generates a synthetic catalogue build. Tests never publish products; their output is a fixture, not a deployable business catalogue. Rebuild with the source catalogue before any separately authorized deployment.

## Environment

Local values belong in `apps/storefront/.env`, which is ignored by Git:

```text
VITE_SITE_URL=https://www.example.com
VITE_WHATSAPP_NUMBER=1234567890
CLOUDINARY_CLOUD_NAME=
```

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

See `arch.md`, `docs/RENDER_DEPLOYMENT.md`, `docs/DEPLOYMENT.md`, `docs/FINAL_GUIDE.md` and `docs/VERIFICATION.md`. No external service, DNS record or production deployment has been created or verified by this repository. Admin login, denied identities, token revocation, direct-host bypass, Cloudinary recovery and commit-to-deploy need separately authorized live verification.

The primary admin at `/` is the custom dashboard modelled on `the base/admin (1).html`. It hides SKU/ID fields, reads the Git catalogue, validates through the shared contract and supports a protected read-only demo preview. The legacy Decap surface remains at `/cms` for advanced recovery edits; it is not linked from the dashboard.

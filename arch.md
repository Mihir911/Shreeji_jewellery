# Approved local implementation architecture

The second owner master prompt authorizes code and local testing and supersedes the earlier three-component proposal. EXACTLY TWO deployments, from ONE PRIVATE repository:

1. Public React/Vite build-time-rendered storefront on Render Static Sites. Output apps/storefront/dist only.
2. ONE admin Render Node Web Service. apps/admin/render-server.mjs serves apps/admin/dist behind a password gate, implements exact-host protection, GitHub OAuth /auth and /callback, GitHub owner/repository checks and protected static delivery. `/` serves a custom vanilla-JS dashboard modelled on the archived owner design; `/cms` retains the bundled Decap surface. The owner approved this design-matched dashboard to hide internal SKU/ID fields while keeping Git as the only catalogue store and avoiding a database or extra deployment. No independent authentication deployment exists.

See docs/RENDER_DEPLOYMENT.md for exact settings and verification. Every admin path, including OAuth, config and hashed JS assets, requires the admin session cookie. The server rejects any request whose forwarded origin does not equal ADMIN_ORIGIN. The popup and callback use the same admin hostname. The legacy Cloudflare Worker in apps/admin/worker is retained only for its existing tests and is not the Render deployment target.

All source, shared contracts and CMS data remain in one private repository. A local Git repository with an origin now exists; remote privacy, branch protection and deployment integration are not verified. No OAuth app, DNS or production deployment has been configured or verified by this work. Original HTML references are archived locally in `the base/`, ignored by Git and excluded from deployment inputs. The previous complete review is preserved in docs/ARCHITECTURE_REVIEW_2026-11-13.md as historical evidence, not current deployment instructions.

Current structure: apps/storefront (React/static generator/catalogue), apps/admin (custom dashboard, Decap/config/Render server), packages/catalog-contract (Zod), scripts (CMS config generation), tests (local automated checks), docs (guides/evidence/migration). No infra/github-oauth-worker exists.

categories.json and collections.json use {entries:[]} to match Decap file collections. Product files use immutable IDs. Complete source validation runs before published projection generation. The public application imports only src/.generated/catalog.json. Build scans public output for draft IDs/SKUs and source maps. Taxonomy relationships are validated in build; CMS structural pre-save validation uses the same Zod contract. Cross-entry uniqueness and relationships remain build-authoritative.

No genuine product catalogue exists locally. All 12 legacy records are preserved in docs/migration/legacy-products.json. Missing authentic SKU/image/specification information prevents safe migration into valid product entries. Start empty, add unpublished owner-supplied records, then publish only confirmed content. Empty storefront sections are deliberate.

Residual risks: the admin password gate is application-level rather than an MFA identity proxy; browser OAuth bearer tokens; broad repo scope; collaborators with direct Git write access; in-memory rate limiting on one instance; signed-cookie state without global replay tracking; media backup dependency; public Cloudinary draft-image URLs; commit-to-deploy delay and invalid commits blocking updates. Revoke OAuth grants rather than relying on logout. The storefront remains static; only the admin has a runtime server. No paid upgrade is authorized.

External registrations, accounts, production secrets, DNS and production deployment require separate approval. Local code completion does not establish production readiness. See docs/VERIFICATION.md for actual results and docs/RENDER_DEPLOYMENT.md for the Render procedure.

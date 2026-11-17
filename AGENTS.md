# Project instructions

## Purpose and approval checkpoint

UPDATE: The owner has now approved local implementation in the second master prompt. Exactly TWO deployments are required: storefront Pages and ONE admin Worker containing Decap, OAuth and protected asset delivery. This update supersedes all earlier separate OAuth deployment and approval-checkpoint text below. No external registrations, authorisations, DNS, secrets or production deployments are authorised.
Build Aurelia locally within the approved two-deployment architecture. Preserve original HTML and PDF. External registrations, authorizations, secrets, DNS, paid plans and production deployment require separate approval.

## Boundaries
- One repository, independently deployed React storefront and standard Decap CMS admin; integrated admin OAuth and asset-protection Worker (same admin deployment).
- Git JSON is the catalogue source of truth. No database, Decap Turbo, D1, KV, Durable Objects, business API, customer accounts, payments, checkout, orders, lead database or sales analytics.
- Product images belong in Cloudinary, never Git or Git LFS. Do not publish the unrelated PDF or legacy admin in storefront output.
- No administrative routes or links in the public storefront. No credentials or draft catalogue in its generated assets.
- Proposed architecture lives in arch.md; existing facts live in agent.md. Architectural changes require documented reasons and user approval for material scope/security changes.

## Conventions after approval
Use npm workspaces: apps/storefront, apps/admin, packages/catalog-contract, apps/admin/worker. Keep JSON in apps/storefront/src/catalog. Validate it before generation. Generate only published content into public HTML and client data. Independent deployment commands and watch paths must include shared dependencies and root lockfile changes.

## Security
Never create GitHub apps, credentials, paid services or third-party authorisations without explicit permission. Never request secrets in chat, source or documentation. Worker secrets stay in provider secret storage; browser environment values are public. Require exact owner GitHub numeric ID and repository push permission at OAuth completion, exact origin/callback checks and browser-bound OAuth state. Admin requires hosting protection on all domain, provider and preview URLs. Repository access remains the write authority; gateway logout does not revoke GitHub tokens.

## Content and design
Preserve cream/wine/gold palette, Georgia/Arial typography, editorial hero, cards, spacing and responsive identity. Document usability fixes before applying them. Prices, stock, reviews, certifications, returns and bestseller claims inherited from the archived sample content remain unverified: replace them with owner-confirmed data before treating them as facts. Use explicit published flags, stable IDs/SKUs/slugs and relationship validation. No editorial/PR publishing workflow.

## Verification
Test schema and CMS consistency, draft exclusion from complete output, static product HTML/metadata and real 404s, storage recovery, enquiry encoding/configuration, search/filter/sort, gallery/variants and mobile/keyboard workflows. Test Worker state/origin/identity failures. Verify deployed owner login, denied identities, token revocation, direct host bypass, Cloudinary and commit-to-deploy before claiming production readiness. Distinguish executed checks from plans and external blockers. Never equate a CMS commit with a live deployment.



The owner explicitly authorized migration of the archived sample content into the real local catalogue. The source catalogue is now Git-tracked JSON with Cloudinary image URLs, published flags, stable IDs/SKUs/slugs and relationship validation. Do not weaken the Cloudinary production contract or reintroduce browser-only catalogue fixtures.

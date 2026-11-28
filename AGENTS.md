# Project instructions

## Purpose and approval checkpoint
- The owner approved a local rewrite into `client/`, `server/` and `admin/`.
- MongoDB is the catalogue source of truth. Git JSON in `oldBase/` is archive/migration input only and is not a live write path.
- Admin authentication is password only. There is no GitHub OAuth, Decap, repository commit, or browser-only catalogue fixture in the live architecture.
- No external registrations, authorisations, DNS, paid plans, secrets or production deployments are authorised without separate approval.

## Boundaries
- One repository with npm workspaces: `client`, `server`, `admin`.
- `client` is the React storefront. `server` is the Node/Express API and serves both production builds. `admin` is the React admin dashboard.
- `oldBase/` preserves the previous source, docs, original HTML/PDF, logos and references. Keep archive assets out of generated deployment output.
- Product images stay in Cloudinary. Never place product images in Git or Git LFS.
- No customer accounts, checkout, payments, orders, lead database, sales analytics or GitHub writes.

## Conventions
- Root scripts drive workspace scripts. Storefront dev runs on port 5173, admin dev on 5174 and API on 4000.
- Vite builds into `server/public/client` and `server/public/admin` so production can run as one Node deployment.
- Validate every catalogue write on the server with the existing schema contract before persisting to MongoDB.
- Keep explicit published flags, stable IDs/SKUs/slugs and relationship validation.
- Preserve cream/wine/gold palette, Georgia/Arial typography, editorial hero, cards, spacing and responsive identity.

## Security
- Never request, print, store or commit secrets in chat, source or documentation.
- Secrets belong in provider secret storage or local untracked env files. Browser configuration values are public.
- Admin writes require an HttpOnly, SameSite session cookie stored in MongoDB with expiry.
- Reject unknown origins for mutating API requests. In production, reject unknown admin hosts.
- Use least-privilege MongoDB credentials, strict body limits, safe headers and no raw database-query endpoints.
- Gateway logout only ends the app session; it does not revoke external credentials.

## Verification
- Test schema validation, draft exclusion, MongoDB migration, static build output, API behaviour, password/session/origin failures and Cloudinary URLs.
- Test search/filter/sort, gallery/variants, wishlist/basket recovery, enquiry encoding and mobile/keyboard workflows.
- Distinguish executed checks from plans and external blockers. Never claim production readiness before deployed verification.

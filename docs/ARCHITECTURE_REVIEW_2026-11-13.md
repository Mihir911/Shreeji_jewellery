# Proposed architecture and approval review

Status: PROPOSED, awaiting owner approval. Research date: 13 November 2026. No implementation, account creation, authorisation, deployment or purchase has occurred. Existing-state evidence is in agent.md. This review applies the 15 requested disciplines within one review; it does not claim independent human reviewers or separate agents.

## 1. Recommendation

Use npm workspaces, React + Vite with build-time React rendering for every public route, standard Decap GitHub backend, Cloudinary media library, a hardened authentication-only Cloudflare Worker, public Cloudflare Pages storefront, and a separate admin static-assets deployment behind Cloudflare Access. Recommend a private project repository and an owner-controlled project-only GitHub identity. No database or persistent application storage service.

The admin hosting recommendation deliberately differs from putting both applications on Pages: use a small static-asset Worker for admin delivery so every asset request can fail closed on host and Access JWT checks. This is hosting enforcement only, not a CMS/business backend. There remain three independently deployed components: storefront, admin host, OAuth proxy. If the owner requires an entirely static admin host without this guard, choose an alternative only after verifying protection of every production/provider/preview hostname.

This architecture fits a modest, single-editor catalogue with infrequent changes and minutes of publication latency. It does not provide live inventory, immediate publication or transactional ordering. A source repository containing unpublished products should be private; build filtering cannot hide drafts in a public Git repository. Cloudinary public delivery URLs are not confidential draft-media storage.

## 2. Proposed structure

```text
jwellery_web/
  AGENTS.md
  agent.md
  arch.md
  README.md                         after implementation
  package.json / package-lock.json   after approval
  .gitignore
  apps/
    storefront/
      package.json
      vite.config.js
      scripts/                      validate + render + output checks
      public/                       public brand assets only
      src/
        components/ pages/ layouts/ hooks/ utils/
        catalog/
          products/<immutable-id>.json
          categories.json
          collections.json
          homepage.json
    admin/
      package.json
      index.html
      config.yml
      src/                          CMS registration, preview, hosting guard
      wrangler.toml
      README.md
  packages/catalog-contract/
    package.json
    src/                            validation and public projection
  infra/github-oauth-worker/
    package.json
    src/
    wrangler.toml
  docs/
    FINAL_GUIDE.md                  only after completion
```

Original HTML files stay untouched during review. After approval, archive them outside deploy outputs once browser-only data is preserved. Keep the unrelated PDF outside repository/deployment inputs; do not delete it. No generic services folder or additional package unless implementation needs it.

## 3. Business and storefront

Visitors browse without accounts. Preserve Aurelia header, hero structure, palette, typography, product card/image ratios, collection mosaic and footer. Retain motion where accessible. Correct the documented keyboard, semantic-link, alt-text, native cursor and reduced-motion problems. Do not carry over unverified reviews/trust promises, payment, cart totals, local lead collection or simulated AI claims.

Routes: /, /shop/, /products/<slug>/, /categories/<slug>/, /collections/, /collections/<slug>/, /wishlist/, /enquiry/, /about/, /contact/ and a genuine 404. Keep optional quick view as a convenience alongside real product links. Hash routes may redirect to relevant new pages where possible; old modals had no stable product URLs to preserve.

Build the homepage from published banners and catalogue flags: category discovery, trending, new arrivals, featured and collections. Hide empty optional sections honestly. Shop supports text/category/collection/material filtering where values exist, alphabetical/newest sorting and genuine-price sorting with null prices last, plus progressive loading. Search/filter state belongs in URL parameters for back/forward and sharing. Avoid indexing every arbitrary filter combination.

Product pages include gallery, meaningful alt text, primary image, description, genuine specifications, explicit variants, price only when confirmed, breadcrumbs, published related products, share/copy link, wishlist and enquiry. Variants have no invented options or stock claims. Share uses native API if supported, clipboard fallback and a visible copyable URL on failure.

LocalStorage stores only stable wishlist IDs and enquiry tuples (product ID, variant ID), not full product copies or customer details. Parse and version defensively; reconcile deleted/unpublished products and removed variants on startup. Handle unavailable/quota-limited storage visibly. Avoid reading browser state during static render so hydration is deterministic.

WhatsApp number: public VITE_WHATSAPP_NUMBER, international digits only, nonzero country-code prefix, 8–15 digit pragmatic validation (format validation does not prove account ownership). Production origin: VITE_SITE_URL, HTTPS with no localhost/private development address. Invalid production settings fail validation; enquiry buttons show an actionable unavailable state in development. Build messages as plain text then encodeURIComponent the whole message. Single/multiple messages include name, actual SKU, selected variant if applicable and canonical product URL. No fabricated missing values, order confirmation or totals. Require variant selection when variants exist. Bound basket/message size with clear guidance to split oversized enquiries; test mobile and desktop redirect behaviour.

## 4. Catalogue contract

Use a shared schema library, provisionally Zod, with JSON parse errors naming file and field. Pin dependencies after compatibility review. Reject unknown fields to catch CMS drift. Validate the complete private source tree before creating a separate published projection; public modules must never glob/import the raw catalogue. Search indexes, source maps, route manifests and bundles must also exclude drafts.

| Product field | Rule |
|---|---|
| id | Required immutable lowercase kebab identifier, unique across products; filename matches id |
| name | Required trimmed nonempty string, practical max 160 characters |
| slug | Required lowercase kebab, unique product route; owner should keep stable |
| sku | Required owner-supplied unique code, 1–64 characters, letters/digits/dot/underscore/hyphen; compare case-insensitively |
| description | Required nonempty plain text, no raw executable HTML |
| category | Required stable category ID existing in categories.json |
| collections | Required array, default empty, unique references to known collection IDs |
| images | List of objects {url, alt}; published product requires at least one; draft can be empty |
| image URL | HTTPS delivery from configured Cloudinary cloud and image resource path; no data/blob/file/javascript URL or raw repository upload |
| image alt | Required meaningful text on each image; first image is primary, reordered in CMS |
| material/plating/purity | Optional genuine strings; retain original metal as material only after owner verification; no inferred plating |
| gemstones | Optional list of genuine strings; do not infer from product name |
| variants | Default empty; each {id, label}, unique stable ID and label within product; no inventory counters |
| price | Required nullable nonnegative finite INR number, max two decimal places; null means enquire, never zero-as-missing |
| published/featured/trending/newArrival | Required booleans, defaults false; flags are editorial selections, not sales evidence |
| availability | Fixed enquiry, or omit entirely if redundant; never claim stock from old counters |
| createdAt | Required valid date for deterministic newest sorting; retain on edits |
| seo | Optional bounded title/description with safe name/description fallback |

Drafts may omit images but must retain valid structural fields and references. A new entry needs a real SKU before its first Git save; clarify this in the form. Published products require a published category and only expose published collection memberships. Unpublishing/deleting a referenced category fails validation until dependent products are reassigned/unpublished. Deleting collections requires clearing references. Homepage category/collection/product references must resolve and must not leak unpublished names.

categories.json and collections.json each contain an entries list with immutable id, name, unique slug, description, optional Cloudinary image with alt, and published boolean. homepage.json contains published banners (id, eyebrow, title, subtitle, image+alt, internal allowlisted CTA path and label), editorial content, and ordered section selections. Use one explicit section ordering strategy, not flags and conflicting hand-maintained product arrays. Flags select product sections; optional stable category/collection order lists control their ordering.

No price/discount/rating/stock migration is automatically trusted. Preserve all 12 legacy records in the archive; prepare unpublished migrations only after identity/SKU decisions, leaving unverified price null and removing unsupported specifications/claims. Owner confirmation remains required for unsupported claims in the archived sample data.

Stable filenames avoid Decap renames on title edits: folder collection uses an explicit ID identifier; slug is a separate field. Categories/collections/homepage use file collections and relation widgets. Shared rules, widget constraints and pre-save validation must match, with integration fixtures asserting field names/defaults/required status. Client validation improves feedback; build validation is authoritative because direct Git edits bypass the CMS. CMS preview renders an unsaved entry in the protected admin; never build public draft routes.

## 5. CMS and Cloudinary

Use standard `backend.name: github`, explicit repository and publication branch (normally main, currently no repository exists), base_url pointing to auth hostname and auth_endpoint auth. Do not set editorial_workflow or open authoring. Saves commit directly to production branch; `published:false` is a stored draft, not a separate editorial branch. Owner can create/edit/delete, search/filter, reorder images/variants, toggle publication/section flags and edit categories/collections/banners in Decap's native UI. No custom management dashboard.

Pin and bundle Decap rather than depending on an unbounded CDN version. Register Cloudinary integration explicitly if using decap-cms-app. Configuration contains public cloud_name and api_key only; API secret is never used in browser code. Owner must also log in to the matching Cloudinary account. Select an image into each gallery object's URL widget and enter alt text; reorder to set the primary image. Force secure URL output and validate host/cloud before save/build. Disable local media selection/upload paths and test that CMS never commits raw images. A media_folder placeholder alone does not enforce this.

Keep original media backups outside Git. Use immutable/versioned delivery URLs, responsive widths and format/quality transformations. Product deletion does not automatically delete a shared Cloudinary image. Deleting an image at Cloudinary can break older deployments and backups; retain assets through the agreed recovery window. Public URLs for draft images remain potentially accessible. Confidential assets would require a separate signed delivery design, outside this proposal.

## 6. GitHub permission decision

The standard backend requires push access [S1]. Configuring one repository in Decap does not constrain an OAuth token's permissions [S4].

| Choice | Permission and account model | Decision / trade-off |
|---|---|---|
| A: project-only owner identity | Private repo typically needs repo scope, confined in practical impact by keeping that account's repository access limited to this project; owner manages separate MFA/recovery | Recommended practical option; scope itself remains broad and also covers future repositories granted to that account |
| B: GitHub App | Can select repository and granular permissions; user identity, installation, expiry, renewal and Decap compatibility must be designed | Better potential least privilege, but standard backend is not automatically an installation-token backend; defer custom adapter complexity |
| C: existing identity | repo may cover all private repositories that identity can access; public_repo is also not repository-specific | Simpler account operation, greater blast radius; only with explicit acceptance |

For B, a stateless Worker can theoretically mint short-lived installation tokens with an App key and owner-bound session; that does not establish compatibility with Decap user lookups, commit attribution, API operations or renewal. Never ship a bare installation token as a presumed replacement. No GitHub App or OAuth App will be registered without approval.

OAuth returns a GitHub access token to Decap in the owner's browser. Browser compromise, XSS or malicious extensions can expose it. An email gateway cannot make a stolen bearer token harmless. Use MFA/passkeys, a dedicated identity/browser profile, minimal repository collaborators and pinned dependencies. Repository write permission also permits code changes, not only catalogue files; GitHub does not make Decap's folder configuration a path-based security boundary. Protect deployment credentials/settings separately.

Revocation: revoke the OAuth grant in GitHub authorised OAuth Apps; remove compromised account/repository access; rotate OAuth client/state secrets if exposed; clear CMS browser storage and terminate Access/IdP sessions. Logout alone is not revocation. Recovery: offline MFA recovery codes and owner-controlled email; recover GitHub and Cloudflare accounts, restore policy, inspect commits/deployments, revert malicious content, and re-authorise only after containment. A replacement owner identity requires deliberate allowlist configuration and permission review.

## 7. OAuth proxy review and hardened design

Decap documents auth/callback popup routes [S2] and links sterlingwes/decap-proxy [S5]. Inspected its src/index.ts and src/oauth.ts directly on the current main branch; no immutable commit has yet been selected. This is a documented third-party template, not an official security audit. Its callback has no state comparison, sends messages with wildcard target and accepts a handshake without checking origin/source. Token exchange helper does not validate HTTP/error responses. Do not deploy it unchanged.

Use its Decap-compatible protocol as reference, with a small reviewed implementation and tests after approval:

1. Exact production auth host and GET /auth only; validate provider and configured CMS site identifier. Do not trust query-supplied origins or redirect destinations. An initial top-level navigation may lack Origin: absence alone is not a safe login rejection rule.
2. Generate at least 256-bit random state. Bind it to an HttpOnly, Secure, SameSite=Lax, host-only short-lived cookie, signed with a Worker secret; include expiry and exact admin origin. No server-side state store. Use a temporary redirect and no-store responses. Use PKCE if supported by the selected GitHub flow, retaining verifier only in protected transient state.
3. Callback must require correct host/path/provider, cookie and matching state, valid expiry/signature, code and exact preconfigured redirect URI. Clear cookie on completion/error. Denied/malformed/expired flows return safe errors before token exchange. No open redirects or arbitrary scopes from request parameters.
4. Exchange code server-side over HTTPS; handle timeout, HTTP failure and provider errors without echoing raw responses. Check /user numeric ID against one owner ID and confirm push permission for the configured repository before releasing token. Reject other users even when they have repository write access.
5. Match Decap's authorizing/authorization message protocol, using exact admin targetOrigin and checking event.origin and event.source===window.opener in the handshake. Safely serialize payloads so HTML/script injection is impossible. Do not put tokens in query strings, cookies or logs. Disable caching/referrers; CSP for callback script; no third-party callback assets.
6. No KV, D1, Durable Objects, token database, business endpoints or product API. Client ID, client secret and state signing key are Worker secrets. Allowed origins, owner numeric ID and repo are explicit configuration. Filter observability so access codes/tokens/query strings are never logged by application diagnostics; audit provider logs too.

Stateless limitation: signed cookies cannot maintain a global consumed-state list. Browser-bound state, short expiry, cookie clearing and GitHub single-use codes mitigate replay; do not claim general server-side nonce revocation. Test concurrent popups (a single cookie may invalidate an earlier login), cookie blocking and popup/COOP behaviour. Do not impose headers that sever the required opener relationship. Return usable retry guidance.

## 8. Owner-only host protection

Dedicated admin.example.com and auth.example.com are illustrative, not purchased domains. Access policy allows exactly the owner's verified email, no broad email domain or bypass rules; start with an 8-hour session and require the chosen identity provider's MFA. GitHub owner-ID and repo permission checks remain separate.

Recommended admin Worker serves bundled static CMS assets only after enforcing exact allowed host and validating Cloudflare Access JWT signature, issuer, audience and expiry. Run hosting guard before ALL assets (including config, scripts, 404 paths and direct asset requests) using run_worker_first. Fetch public identity signing keys as necessary without application persistence. Fail closed on invalid identity/key checks; do not trust an unsigned Access header. This hosting Worker has no catalogue API or Git credentials.

Disable workers.dev and version/preview URLs on admin, remove stale deployments/aliases, and reject unknown hosts in code as defence in depth. A single protected custom domain plus a public provider URL is unacceptable. Admin CI must disable previews or protect each; do not create preview links that expose the admin bundle. OAuth host remains outside the Access application so callbacks work, with its own strict host/state checks. Exact routing/Access behaviour must be proved on the chosen account before calling it owner-only.

Pages alternative: preview protection alone is insufficient evidence of production pages.dev protection. Vercel alternative: independent roots are supported [S13], but account/plan protection across custom/preview/provider domains must be verified; no recommendation to buy a plan now. This proposal uses Cloudflare to reduce provider count and make host enforcement explicit.

## 9. Publication, deployments and recovery

Owner edits -> Cloudinary upload/select -> CMS validation -> direct JSON commit -> relevant storefront build -> full schema/reference validation -> published projection -> prerender/output checks -> atomic successful deployment -> new public site. Saving a draft may build, but cannot add a public route, search entry or bundled draft record. CMS save success means Git commit only. Add visible guidance and links to provider build history/Git commit status; do not promise a live in-CMS deployment indicator unless the selected provider exposes a reliable verified status context. No extra status backend.

| Deployment | Proposed inputs / output | Trigger |
|---|---|---|
| Storefront Pages | Root workspace install; storefront validate/client+render build; only apps/storefront/dist published | apps/storefront/**, packages/catalog-contract/**, root package/lock/tool config |
| Admin static-assets Worker | Root install; admin bundle plus hosting guard; only admin assets | apps/admin/**, contract/** if preview imports it, root lock/config |
| OAuth Worker | Root install; independent Worker build/test/deploy | infra/github-oauth-worker/**, root lock/config |

Use provider native Git integration and watch paths when supported [S11/S12]; otherwise explicit path-filtered CI jobs with separately scoped deployment secrets. Pin Node/tool versions. The existing workspace has no Git remote/main branch; verify/create only after approval. Do not configure full-repository static uploads. A catalogue commit must verifiably rebuild storefront even though its JSON is below src/catalog. Root dependency changes may correctly rebuild all apps. Account-wide build queues can still delay deployment.

Direct publishing means an invalid commit can land on main; build checks preserve last good site but cannot prevent the commit itself. Do not force PR requirements that defeat the locked owner workflow. Schema validation in CMS reduces errors; CI reports them. Owner resolves/reverts the bad commit or fixes via CMS; avoid force-pushing and do not overwrite conflicting edits. Use one editing tab, refresh before retry, preserve unsaved text separately, and inspect current Git version on conflicts.

On failed deployment show last good site, inspect error path, fix/revert commit, rebuild, then verify live version. Emergency host rollback restores service; also revert/fix Git so the next deployment does not repeat the incident. For accidental deletion use Git history/revert. Default to unpublish over delete; stable URLs for removed products return real 404 unless a genuine replacement justifies a redirect. Consider a small validated redirect map after real migration needs emerge. No blanket redirect to homepage.

Backup: private repository clone/bundle in an owner-controlled independent location plus separate Cloudinary original exports/asset manifest and provider configuration/recovery records. Git history alone is not an independent backup; URLs do not back up media. Agree backup frequency/recovery window before launch and exercise restoring catalogue AND images. Never back up secrets into Git.

## 10. SEO and performance decision

| Approach | Benefits | Costs | Decision |
|---|---|---|---|
| Vite SPA + build-time React render | React/Vite fit, static host, small toolchain; reusable React tree | Need explicit route enumeration, hydration and output tests | Recommended for modest catalogue |
| React-compatible SSG such as framework prerendering | More route/render conventions out of box | Framework adoption and dependency/version choices | Viable fallback if custom rendering becomes complex |
| Next.js output:export | Established static-route and metadata conventions, React | More framework surface; server features unavailable in export, image optimisation needs static delivery strategy | Valid alternative, not necessary for this small migration |

Use React DOM server at BUILD time, not a deployed Node server. Vite documents its SSR API as low-level [S14]; keep rendering small and deterministic and switch to a supported React SSG if maintenance exceeds that boundary. Next static export is explicitly supported [S15]; reject default server runtime deployment because it adds no business value here.

Prerender homepage, catalogue/category/collection and each published product with real content in HTML, unique title/description, HTTPS canonical, Open Graph, meaningful images and breadcrumbs. Product JSON-LD includes verified name/images/description/SKU/brand only; omit fabricated offers, availability, aggregateRating/reviews. No guaranteed rich-result eligibility when required commercial offer/review data is absent. Generate sitemap from published canonical routes and robots.txt; private admin uses noindex only as a secondary signal.

No-JS fetch of a product must contain name, description and metadata. Static host must resolve directory-index routes on direct navigation/refresh and return actual 404 for unknown products; no blanket SPA fallback masking errors. Test exported output and deployed responses, not just DOM updates after hydration.

Image widths/heights/aspect ratios reserve space; use responsive Cloudinary delivery. First hero/primary product image eager with appropriate priority, below-fold images lazy. Avoid loading all hero originals or catalogue galleries on startup. Split page JS, lazy-load optional gallery interactions, disable nonessential motion on reduced-motion and keep content visible without animation JS. Emit a minimal published search index; measure output size and build duration at actual scale plus 100/1,000 synthetic entries in tests. Do not set fake performance scores. Large catalogues may need partitioned indexes/routes and longer build budgets; there is no unlimited-scale promise.

## 11. Service dependencies and costs

No paid infrastructure is authorised. A free launch may be feasible, not guaranteed. Pricing checked from official sources on research date; recheck entitlement in the actual account before deployment.

| Service | Verified current baseline | Budget/operational caveat |
|---|---|---|
| Standard Decap | Open-source CMS; self-hosted deployment | Maintenance/authentication are still our responsibility |
| Cloudflare Access | Pricing page offers $0 plan for teams under 50; pay-as-you-go shown $7/user/month [S9] | One owner fits user count; feature/account eligibility and support expectations need checking |
| Workers | Official pricing lists free tier and paid request/CPU billing [S10] | OAuth and admin hosting guard invoke dynamic code; budget based on usage, not static-asset assumptions |
| Pages | Free plan currently 500 builds/month, one concurrent build, 20-minute timeout [S8] | Every CMS save including drafts can consume build capacity; no publication SLA |
| Cloudinary | Free Image/Video API plan has 25 resource credits; storage, bandwidth and transforms share quota [S7] | Validate Media Library entitlement in owner account; keep originals, monitor usage; no guaranteed unlimited media |
| GitHub | Repository and OAuth account dependency | Check chosen account/organisation plan and policy; no paid GitHub feature assumed |
| Domain / email / WhatsApp | External owner-provided services | Domain renewal, email/MFA recovery, connectivity and WhatsApp app availability remain dependencies |

No exact monthly total without catalogue/image traffic, build frequency, domains and account entitlements. Paid Cloudinary/hosting upgrades need an explicit budget decision. Vendor migration is feasible because products are JSON and frontend static; Cloudinary URLs and OAuth protocol integration are provider coupling requiring a media manifest and replacement auth deployment.

## 12. Architecture decisions

- ADR-01: Git-backed JSON accepted for single owner, small catalogue, history/restore and no database. Accept build latency/conflicts; reject live inventory and orders.
- ADR-02: Standard Decap selected over custom dashboard and Turbo. Lower maintenance and direct Git publishing; accept GitHub/browser token exposure. No editorial PR workflow.
- ADR-03: Dedicated owner GitHub identity recommended over existing broad-access identity. GitHub App adapter deferred until least-privilege gains justify tested adapter/renewal work.
- ADR-04: Harden documented OAuth template, do not copy unchanged. State cookie and exact messaging required; no persistence-based nonce/session infrastructure.
- ADR-05: Separate admin with Access plus guarded static hosting chosen to address provider-origin bypass. Additional hosting logic is justified security scope, not a business backend.
- ADR-06: Vite build-time React rendering provisionally chosen over SPA-only and Next export. Approval accepts responsibility for static-output/hydration tests.
- ADR-07: Cloudinary integration selected; no Git image fallback. Separate login and backup remain necessary.
- ADR-08: Owner-approved migration publishes inherited sample content; unsupported claims and genuine content confirmation remain launch dependencies.

## 13. Committee review before implementation

Evidence refers to source findings in agent.md or sources below. Each row is a distinct disciplinary lens, not a claim of external committee certification.

| Perspective / issue | Evidence | Severity | Impact | Recommendation | Trade-off | Owner decision |
|---|---|---|---|---|---|---|
| Principal architect: Git CMS suitability and scale | 12 sample records; no live inventory need; S1/S2 | Medium | Full rebuilds and Git conflicts at high update rates | Accept for one editor; measure build/index growth | Simplicity vs immediate content changes | Approve baseline |
| Senior React engineer: modal-only routes and global state | route/openProductViewer in legacy file | High | Unshareable products and stale cart copies | Static React routes, ID-based browser state | More build/render testing | Approve rendering choice |
| Frontend architect: draft leakage | Raw source imports would include unpublished JSON | High | Drafts visible in bundles despite hidden UI | Separate validated public projection before bundling | Extra generation step | No, required boundary |
| UI/UX designer: accessibility and preserved brand | CSS audit; clickable images; hidden reveal/hover controls | Medium | Keyboard/mobile users lose controls/content | Preserve visual tokens; semantic links/focus/native cursor | Minor interaction differences | No, documented usability fix |
| Git CMS specialist: direct saves and merge conflicts | S1/S2 and locked no-editorial requirement | High | Bad JSON on main blocks site updates | Pre-save checks + fail-closed build; refresh/retry conflict guidance | Commit may succeed while deploy fails | Accept operational limitation |
| Data architect: deletion/reference/slug consistency | No existing schema/SKUs; hardcoded category lists | High | Broken links and orphaned filters | Immutable IDs, validation, stable slugs; prefer unpublish | More disciplined content entry | Confirm real codes/content |
| Security engineer: broad repo scope and weak auth sample | S4/S5/S6 | Critical | Browser token compromise may affect all accessible repos | Dedicated identity; hardened state; owner-ID check; MFA | Extra account/recovery work | Choose A/B/C |
| SEO specialist: SPA discovery and deletion | Hash routes and one title; S14/S15 | High | Product URLs lack static content; removed pages break | Prerender all routes, real 404/canonical/sitemap; genuine redirects | Build duration grows | Approve rendering baseline |
| Performance engineer: images/bundle size | 1200–1800px remote image URLs; whole catalogue globals | Medium | Slow mobile loads and large search payloads | Responsive Cloudinary, lazy below-fold, partition when measured | Image transforms consume quota | No initial change decision |
| QA engineer: owner-only claim unproved | No running auth/deploy; S3/S16/S17 | Critical | Public provider/preview bypass or wrong-user token | Browser + HTTP tests for all hosts, expiry/revocation/CSRF | Requires real staging accounts | Approve later setup separately |
| DevOps engineer: build failure and trigger independence | No Git/CI; S8/S11/S12/S13 | High | Commits never go live or rebuild every app | Explicit watch paths, retained successful deployment, tested rollback | Provider quotas/queues remain | Approve provider direction |
| Business analyst: unsupported claims | Inherited sample prices/stock/reviews/payment/leads in source | High | Misleading customers and missed enquiries | Owner-confirmed catalogue; WhatsApp only; remove unsupported claims | Initial public catalogue may be empty | Supply genuine business data |
| Product manager: publication expectations | CMS commit precedes build | High | Owner tells customer product is live too early | Label save vs deployment distinctly; show build links | Minutes of delay | Accept workflow |
| Operations specialist: backup/recovery/vendor costs | Browser-only data; Git doesn't include Cloudinary originals; S7–S10 | High | Account lockout/deleted media stops operations | Independent backups, recovery codes, restore drill and quota monitoring | Ongoing owner tasks | Agree backup/budget policy |
| Devil's advocate: gateway is not token revocation | S4; Decap token must reach browser | High | Stolen token works outside protected UI; repo writers bypass OAuth | Minimise repo writers, revoke grant, audit code/deploy privileges; reconsider App if risk unacceptable | Standard backend cannot enforce content-path-only tokens | Explicit acceptance of residual scope |

## 14. Verification plan (NOT executed)

1. Unit/contract: valid and malformed JSON, missing fields, duplicate IDs/slugs/SKUs, invalid image hosts, broken references, draft images, unpublished relationships, CMS field/schema parity.
2. Output: no draft strings/IDs/URLs in HTML/JS/index/source maps; every published route has correct static content, canonical/OG/JSON-LD; sitemap/robots and genuine missing-page responses.
3. Customer browser: home/category/collection, search/filter/sort/pagination, direct route refresh, gallery/related/share, wishlist persistence/corruption/disabled storage, basket remove/variants, single/multiple enquiries, invalid phone/site configuration; keyboard and 390/768/1440px layouts.
4. OAuth: missing/mismatched/tampered/expired state, missing cookie/code, wrong provider/host/origin/opener, replay, provider rejection/timeout, wrong owner, absent push access, revoked token, popup close/cookie restrictions; assert logs contain no secrets.
5. Admin staging: owner/nonowner login/logout, Access expiry vs GitHub-token lifetime, create/edit/delete, draft/publish/unpublish, taxonomy/banner/variant management, Cloudinary login/upload/select/gallery/alt, invalid saves and conflict recovery.
6. Git/deployment: actual direct commit, failed commit, malformed external JSON, successful catalogue rebuild, deployment failure preserving previous site, unpublish removing public artifacts, independent admin/Worker triggers and root shared dependency triggers.
7. Hosting security: anonymous requests to every admin domain/provider/version URL and direct config/JS asset path; expired/missing/forged Access JWT, nonowner identity, revoked GitHub grant, unauthorised direct GitHub writes; storefront contains no write capability or credentials.
8. Recovery: restore deleted JSON and media, re-run build from clean install, roll back deployment and reconcile Git; record observed times and limitations.

No test in this list is passed by documentation. External workflow tests remain blocked on authorised accounts/configuration, not on passwords pasted into chat. docs/FINAL_GUIDE.md is intentionally not created yet.

## 15. Pending decisions and approval boundary

Approve or amend: (1) Vite + build-time React rendering; (2) standard Decap with project-only owner GitHub identity/private repository; (3) Cloudflare Pages storefront + Access-protected guarded admin static host + separate hardened OAuth Worker; (4) Cloudinary and owner-approved migration of archived sample content.

Before real deployment collect only nonsecret identifiers: repository/branch, owner numeric GitHub ID and verified Access email, public/admin/auth domains, Cloudinary cloud name/public API key, verified business WhatsApp number and genuine catalogue content. Secrets are entered directly into provider secret controls after separately approved application setup. Agree backup interval, asset retention and budget threshold. Clarify whether any draft imagery needs confidentiality beyond unlisted public Cloudinary URLs.

STOP HERE. The user's pasted request, Section 17 Stage 7, says “Wait for my approval before starting the rewrite.” Implementation remains unauthorised until that approval. Registering apps, authorising services and purchasing plans are separately approval-bound even after code rewrite approval.

## Official documentation and inspected implementation

- S1: [Decap GitHub backend](https://decapcms.org/docs/github-backend/)
- S2: [Decap backend/proxy configuration](https://decapcms.org/docs/backends-overview/)
- S3: [Cloudflare Access policies](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/)
- S4: [GitHub OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)
- S5: [Decap-linked template source](https://github.com/sterlingwes/decap-proxy), inspected [index.ts](https://raw.githubusercontent.com/sterlingwes/decap-proxy/main/src/index.ts) and [oauth.ts](https://raw.githubusercontent.com/sterlingwes/decap-proxy/main/src/oauth.ts); branch references are mutable and require pinning before adoption.
- S6: [GitHub Apps](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps)
- S7: [Cloudinary billing](https://cloudinary.com/documentation/billing_and_plans)
- S8: [Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- S9: [Cloudflare Zero Trust pricing](https://www.cloudflare.com/plans/zero-trust-services/)
- S10: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- S11: [Pages monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/)
- S12: [Workers GitHub builds](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/)
- S13: [Vercel monorepos](https://vercel.com/docs/monorepos)
- S14: [Vite SSR/build rendering API](https://vite.dev/guide/ssr.html)
- S15: [Next.js static export](https://nextjs.org/docs/app/guides/static-exports)
- S16: [Worker-first static asset routing](https://developers.cloudflare.com/workers/static-assets/routing/advanced/)
- S17: [Access JWT verification](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
- S18: [Decap Cloudinary integration](https://decapcms.org/docs/cloudinary/)
- S19: [Worker version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
- S20: [Decap editorial workflows and default direct saves](https://decapcms.org/docs/editorial-workflows/)

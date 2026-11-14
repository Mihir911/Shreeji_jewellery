# Historical Cloudflare routing design (superseded)

> The current deployment target is Render. See `RENDER_DEPLOYMENT.md`. The notes below describe the retained legacy Worker and its tests; they are not the production routing instructions.

# Exactly two deployments: routing proof and remaining verification

There is one Pages storefront and one admin Worker with Static Assets. No third Worker exists. All admin handlers are in apps/admin/worker/index.js.

`[assets] run_worker_first = true` invokes the same Worker before every static asset. Cloudflare documents authentication as a use case: https://developers.cloudflare.com/workers/static-assets/routing/worker-script/ . The handler checks exact HTTPS origin and signed owner Access JWT before dispatching `/auth`, `/callback` or `ASSETS.fetch`. This permits direct asset protection and callbacks in one deployment, without an unprotected callback exception. Decap opens the popup on the same admin origin; a top-level GitHub return uses SameSite=Lax cookies. An active Access session is required throughout. Expiry during login requires retry.

Create one Access application for the ENTIRE admin hostname, no path exemptions or bypass policies, allowing only the exact verified owner email. Configure that application's issuer/audience and owner email in Worker vars. The worker additionally validates JWT signature (RS256/kid), claims, issuer, audience, expiry and email. Do not use ctx.access or unsigned headers. Configure a custom domain to this one Worker after separate authorization; disable workers.dev and preview URLs. The exact-origin check rejects alternate hosts even if reached through an alias. Never add a raw static hosting deployment for admin dist.

The `/auth` handler creates a signed browser-bound 256-bit state cookie tied to the Access subject. `/callback` verifies it, exchanges code server-side, verifies numeric GitHub owner and private repo push permission, and emits exact-origin/source-checked Decap messaging. No wildcard target is used. No COOP header severs window.opener. A stale Access session, blocked popup or rejected cookie fails closed. Concurrent logins invalidate the earlier state cookie. Stateless state cannot track consumed nonces globally; GitHub codes are single-use. Logout at Access/Decap does not revoke a stolen GitHub token.

This is a documented routing capability and locally testable handler design, NOT evidence that a live policy, DNS, provider aliases or GitHub popup login have been tested. Those require separately authorized external setup. Test anonymous and wrong-identity requests on index/config/JS and every hostname, owner login, expired Access sessions, revoked GitHub grants, and actual popup handshake before launch. Provider request logging must not retain callback query strings or secrets; application code does not log them, and Worker observability is disabled in the template.

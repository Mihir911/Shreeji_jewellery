# Existing project audit

Inspected 13 November 2026. This document records existing source facts, not target architecture. Inspection was static source review; no browser workflow or hosted-security test has been run.

## Inventory

```text
D:/Downloads/jwellery_web/
  admin (1).html                  28,454 bytes
  jewellery-website.html          73,459 bytes
  Mithu Singh Final wdt Sign.pdf 749,417 bytes
```

Both HTML files were later moved to the local-only `the base/` folder, which is ignored by Git and excluded from builds.

There was no package.json, dependency lockfile, source tree, test suite, hosting configuration, environment file or .git directory. `git status --short` reported that this is not a repository. Node v22.23.4 is available; `python` was not found. The PDF has no source references in either HTML file; its contents have not been opened because no application dependency was found and it may be unrelated personal material. No remote repository, branch, domain or active hosting account is evidenced here.

## Technologies and responsibilities

Both applications are self-contained HTML/CSS/vanilla JavaScript with inline event handlers, no React or build pipeline. Native APIs include LocalStorage, sessionStorage, window.name, postMessage, FileReader, canvas, IntersectionObserver and window.open. No custom server, database or authenticated Git integration exists. Razorpay checkout script is loaded on demand. Images use remote Unsplash URLs; a generated inline SVG supplies storefront image fallbacks. No local jewellery image files, Cloudinary integration or external font dependency was found.

Storefront hash routes are home, shop, collections, about and contact (`route`, line 593). Product details are a modal (`openProductViewer`, line 517), with no distinct product URLs. Components are DOM templates/functions rather than modules: header/mobile menu, rotating hero/search, category grid, new/most-loved/collection product grids, editorial split, promises, gift cards, review carousel, footer, cart/wishlist drawers, search modal, product viewer, checkout, simulated AI stylist, WhatsApp and contact form.

Admin tabs cover products, banners, reviews, leads and settings. Product editing supports one image, category dropdown, price/old price, metal, purity, arbitrary badge/collection, stock and description. Banner management adds/removes records. Reviews are manually entered. Leads are read from the current browser; there is no delivery service. Settings store WhatsApp and Razorpay key ID. Export downloads JSON; reset restores sample defaults.

## Catalogue and state

Each file duplicates DEFAULT_PRODUCTS: 12 records, numeric IDs 101–112. Fields: id, name, category, price, oldPrice, metal, purity, badge, collection, stock, image, description. There is no SKU, slug, publication flag, image gallery/alt record, variant model, reference schema or validation pipeline. Seven product categories include Rings, Earrings, Bracelets, Pendants, Necklaces, Bangles and Mangalsutra; the homepage category list omits Bangles. Three default banners and four five-star sample reviews are duplicated. Some descriptions say diamond-inspired; actual product composition, pricing and image ownership are unverified. The reset button explicitly calls this a sample catalogue.

Admin keys use aurelia_admin_final_*; storefront keys use aurelia_final_* for products, banners, reviews, settings, cart, wishlist and leads. Session login uses aurelia_admin_final_login. Storage wrappers fall back to in-memory storage on browser errors, potentially losing changes on reload. Many initial JSON.parse calls have no corruption handling. Browser storage is not cross-device publishing or durable backup. No environment variables exist; defaults are inline, including a placeholder WhatsApp number.

`syncStore` opens jewellery-website.html, transfers a payload via window.name and sends repeated wildcard postMessages. Storefront startup consumes the window.name payload and its message listener accepts AURELIA_FINAL_SYNC with no origin/source authentication (line 603). Admin ACK listener also lacks origin verification. Sync success means browser receipt, not public hosting deployment.

## Existing visual language / design audit

Source-derived design, not screenshot verification:

| Element | Existing specification |
|---|---|
| Brand | AURELIA wordmark with gold final letters; fine jewellery/editorial presentation |
| Palette | paper #f7f1e8, secondary #eee4d6/#e6d9c7, ink #18130e, muted #766c60, wine #6d2632/#7f3440, gold #b8893c/#d8b970, white #fffdf9 |
| Type | Georgia serif wordmark/headlines/product titles; Arial/Helvetica body and compact uppercase letter-spaced labels |
| Header | Dark 32px marquee, sticky translucent 82px header shrinking to 70px, centred wordmark, left nav/right circular actions |
| Hero | Full viewport editorial image, dark gradient, large serif heading, pill CTAs, search, slide indicators, rotating scroll ring |
| Layout | Sections typically 100px vertical and 5vw horizontal; four-column products, six-column categories; alternating cream areas |
| Cards | Portrait image ratios (.82 products, .78 categories), gold/wine accents, wish button, hover reveal action, zoom images |
| Editorial | Dark split image/text block; large type; collection mosaic; wine review area and dark footer |
| Motion | 6.5-second hero timer, fades, scale/parallax, hover lift, scroll reveals, custom gold cursor, loader |
| Responsive | 1050px and 650px main breakpoints, 780px product modal, 650px search; coarse pointer and reduced-motion CSS |
| Admin | Dark brown/black panels, gold controls, rounded forms/cards; 950px and 600px breakpoints |

Reusable assets are the CSS, inline icons/SVG fallback, layout and image compositions, not verified product photographs. External image availability/licensing and visual correspondence have not been tested.

Usability problems found in source: clickable images/headings substitute for semantic links; category/hero images lack alt attributes; icon and dialog keyboard semantics/focus restoration need verification; hover-only controls need keyboard equivalents; cursor:none removes the native cursor on fine pointers; reveal classes start invisible, so animation/JS failure can hide content. CSS reduced-motion support exists but the JS timers and requestAnimationFrame loop continue. Hero regenerates identical input IDs for several slides. These justify targeted fixes while preserving the brand.

## Functionality assessment

Present in source, not runtime-certified: category filtering; price/newest sorting; text search over product fields; product modal; wishlist/cart persistence; banner rotation; admin local CRUD/image compression; browser sync; WhatsApp redirect. New and most-loved sections use array slices (`renderAll`, line 502), not explicit content flags. Collections are largely hardcoded rather than relationships. Search returns at most 12 results; shop has no pagination. There are no galleries, variants, related products, per-product sharing or draft controls.

Misleading/incomplete workflows: submitLead (line 592) says an appointment request is saved but stores it only locally. AI stylist (line 591) is keyword/budget matching, not a connected AI service. Cart checkout and payment are present despite the requested enquiry-only business model. payOnline (line 586) has no evidenced server-side payment verification. WhatsApp text lacks SKU, variants and stable product links, concatenates partially encoded text and accepts an unvalidated placeholder number.

## Security and technical debt

| Severity | Evidence | Practical consequence |
|---|---|---|
| Critical for a hosted admin claim | admin lines 39/81–83: password is disclosed in page, checked in JS, session flag unlocks UI | No server-enforced owner authorisation; anyone can bypass the screen |
| High | storefront line 603 and admin sync use unauthenticated/wildcard messaging | Another window can inject local catalogue/settings if it can message this page |
| High | Browser-only lead saving and local publication messaging | Business may believe requests/updates reached owner/public when they did not |
| High | Inherited sample prices, reviews, inventory and trust claims rendered publicly | No evidence supports customer-facing claims |
| High | Dynamic HTML templates and arbitrary image/banner URL fields | Escaping text does not validate URL schemes; interpolation contexts require review |
| Medium | Unprotected JSON parsing and duplicated catalogue/code | Corrupted storage can stop startup; two data copies can diverge |
| Medium | One hash-routed HTML title and modal-only product viewer | No independent static product documents, canonical metadata or evidenced sitemap/structured data |

No real credentials were identified in source; the visible admin password is not a security boundary. No hosted configuration exists to evaluate transport headers, access policies or direct provider URLs. The source provides no authenticated public write API, so the messaging defect is local browser tampering, not evidence of a remote Git write vulnerability.

## Migration dependencies and audit limits

Need owner confirmation of real brand/content/products/prices/materials, Cloudinary images and rights, WhatsApp number, GitHub repository/identity, domains and provider accounts. Existing browser-only owner changes may differ from DEFAULT_PRODUCTS: preserve/export those on the owner's machine before migration. No files have been moved or rewritten. No build, workflow, mobile or live security tests can be reported as passed from this inspection.

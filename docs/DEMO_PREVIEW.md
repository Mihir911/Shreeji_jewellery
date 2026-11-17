# Local demo preview

The owner explicitly requested demo catalogue data and closer preservation of the original HTML design. `npm run dev` now launches this demo preview directly (default port 5173); to use a specific port:

```powershell
npm run demo -w @aurelia/storefront -- --port 5174
```

To view the real, intentionally empty production catalogue locally, use `npm run dev:empty -w @aurelia/storefront`.

The explicit demo script derives 12 products, seven categories, collections, three banners and sample reviews from the original storefront HTML. All demo product IDs/codes have DEMO prefixes. Sample prices/specifications/reviews are labelled locally; no real purchase or WhatsApp message is sent. The original Unsplash images are used only in this local demonstration, keeping the existing visual reference. Gallery alternate images are crops of the same demo asset, not fabricated additional product photography.

The production catalogue remains unchanged and empty; its Cloudinary-only validation is intact. Production `npm run build:storefront` always prepares its own validated source projection and never imports the demo generator. Demo content is written only to the ignored generated directory. No public deployment or external account configuration has occurred. Tests that generate synthetic projections can replace the running preview's data; rerun `node apps/storefront/scripts/demo.mjs` afterward to restore it.

Restored: photo hero/banner selection and reduced-motion-aware rotation, hero search, original category-card design, new-arrival grid, editorial image split, featured/trending grids, gift tiles, labelled sample review layout, collection mosaic, icon header and footer. Accessibility retains native cursor, focus-visible and content without animation JS. Product pages provide gallery/variants, related products, favourite/share and basket selection. Basket variants are editable. Contact uses the original split layout but previews/opens WhatsApp without saving leads or personal data.

The primary admin at `/` is a custom dark/gold dashboard modelled on the original admin HTML. It is password-gated and offers a protected read-only demo preview from `apps/admin/public/demo-catalog.json`; demo data is never committed to the storefront catalogue. The old browser-sync, payment settings and lead database are not reintroduced. The legacy Decap surface remains at `/cms` for advanced recovery edits. Admin owner login and media operations still require authorized external configuration. Known upstream dependency advisories and launch gates remain in VERIFICATION.md.

Automated demo unit coverage checks catalogue extraction and separation from production. Browser script: `node scripts/demo-browser-check.mjs` against the running preview; covers home/banner/categories, 12-product search, gallery/required variants, basket variant persistence, favourites, preview enquiries/contact, mobile Escape and 390/768/1440 layouts. Its execution outcome is recorded in VERIFICATION.md.

# Catalogue migration record

The source catalogue in `apps/storefront/src/catalog/` now contains 12 published products, 7 categories, 11 collections, 3 banners and 4 reviews. Product IDs are stable slugs, SKUs use the `AUR-101` sequence, and all images are Cloudinary URLs under `aurelia/catalogue/...`.

The owner explicitly authorized migration of the archived sample content for the local catalogue. Prices, stock states, reviews and product claims inherited from that archive remain unverified business content; replace them with owner-confirmed data before treating them as facts.

`legacy-products.json` remains a verbatim extraction of the original storefront's 12 `DEFAULT_PRODUCTS`. Original HTML files live in the local-only `the base/` folder, which is ignored by Git and excluded from deployment inputs. On the original owner's browser, use Export JSON Backup before clearing anything; compare that export with this archive rather than assuming defaults are latest.

Future migrations must use owner-supplied SKUs because the contract requires them even for drafts. Create unpublished entries, set unverified optional values/price to null and omit unsupported claims. Upload approved photographs to Cloudinary. Never import legacy stock, reviews, discounts or unsupported certification promises.

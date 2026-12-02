import {
  projectPublished,
  validateCatalog,
} from "../validation/catalogueSchema.js";
import {
  previewCatalogueModel,
  readCatalogueModel,
  replaceCatalogueModel,
} from "../models/catalogueModel.js";

// @desc    Validate a catalogue payload against the storefront contract
// @access  Internal
export function validateCatalogue(runtime, body) {
  return validateCatalog(body, runtime.config.cloudName || undefined);
}

// @desc    Get the published storefront catalogue
// @access  Internal
export async function loadPublicCatalogue(runtime) {
  const raw = runtime.previewOnly
    ? await previewCatalogueModel(runtime.previewFile)
    : await readCatalogueModel(runtime.getDb);
  const catalog = runtime.previewOnly ? validateCatalogue(runtime, raw) : raw;
  return projectPublished(catalog);
}

// @desc    Get the full catalogue for admin editing
// @access  Internal
export async function readAdminCatalogue(runtime) {
  return readCatalogueModel(runtime.getDb);
}

// @desc    Count catalogue records by type
// @access  Internal
export function countCatalogue(catalog) {
  return {
    products: catalog.products.length,
    categories: catalog.categories.length,
    collections: catalog.collections.length,
    banners: catalog.homepage.banners.length,
    reviews: catalog.homepage.reviews.length,
  };
}

// @desc    Persist a validated catalogue at the expected revision
// @access  Internal
export async function persistCatalogue(runtime, catalog, expectedRevision) {
  const result = await replaceCatalogueModel(
    runtime.getDb,
    catalog,
    expectedRevision,
  );
  return { counts: countCatalogue(catalog), revision: result.revision };
}

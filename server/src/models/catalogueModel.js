import {
  readCatalog,
  readPreviewCatalog,
  replaceCatalogue,
} from "./catalogueRepository.js";

// @desc    Read the catalogue from MongoDB
// @access  Internal
export async function readCatalogueModel(getDb) {
  return readCatalog(await getDb());
}

// @desc    Read the local preview catalogue snapshot
// @access  Internal
export async function previewCatalogueModel(previewFile) {
  return readPreviewCatalog(previewFile);
}

// @desc    Replace the MongoDB catalogue at the expected revision
// @access  Internal
export async function replaceCatalogueModel(getDb, catalog, expectedRevision) {
  return replaceCatalogue(await getDb(), catalog, expectedRevision);
}

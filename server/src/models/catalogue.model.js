import { readCatalog, readPreviewCatalog, replaceCatalogue } from "./catalogue.repository.js";

export function createCatalogueModel(getDb) {
  return {
    async read() {
      return readCatalog(await getDb());
    },
    async preview() {
      return readPreviewCatalog();
    },
    async replace(catalog) {
      return replaceCatalogue(await getDb(), catalog);
    },
  };
}

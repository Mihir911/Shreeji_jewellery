import { projectPublished, validateCatalog } from "../validation/catalogue.schema.js";

export function createCatalogueService(model, options = {}) {
  const previewOnly = Boolean(options.previewOnly);
  const cloudName = options.cloudName || "";

  function validate(body) {
    return validateCatalog(body, cloudName || undefined);
  }

  async function loadPublic() {
    const raw = previewOnly ? await model.preview() : await model.read();
    const catalog = previewOnly ? validate(raw) : raw;
    return projectPublished(catalog);
  }

  async function readAdmin() {
    return model.read();
  }

  function counts(catalog) {
    return {
      products: catalog.products.length,
      categories: catalog.categories.length,
      collections: catalog.collections.length,
      banners: catalog.homepage.banners.length,
      reviews: catalog.homepage.reviews.length,
    };
  }

  async function persist(catalog) {
    await model.replace(catalog);
    return counts(catalog);
  }

  return { validate, counts, loadPublic, readAdmin, persist };
}

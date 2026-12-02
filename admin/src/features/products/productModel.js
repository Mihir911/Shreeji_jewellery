import { today } from "../../lib/format.js";
import { nextSku, uniqueId } from "../../lib/ids.js";

export function productForEdit(product) {
  return {
    editId: product.id,
    name: product.name || "",
    cat: product.category || "",
    price: product.price ?? "",
    priceOnEnquiry: product.price === null,
    oldPrice: product.oldPrice ?? "",
    metal: product.material || "",
    weight: product.weight ?? "",
    purity: product.purity || "",
    badge: product.badge || "",
    collections: [...(product.collections || [])],
    stock: product.stock == null ? "" : String(product.stock),
    images: (product.images || []).map((image) => ({ ...image })),
    published: product.published !== false,
    featured: Boolean(product.featured),
    trending: Boolean(product.trending),
    newArrival: Boolean(product.newArrival),
    desc: product.description || "",
  };
}

function normalizeImages(form, name) {
  return (form.images || [])
    .map((image) => ({
      url: String(image.url || "").trim(),
      alt: String(image.alt || name).trim() || name,
    }))
    .filter((image) => image.url);
}

export function productInput(form, catalog) {
  const existing = form.editId
    ? catalog.products.find((item) => item.id === form.editId)
    : null;
  const name = form.name.trim();
  const priceOnEnquiry = Boolean(form.priceOnEnquiry);
  const priceBlank = String(form.price ?? "").trim() === "";
  const price = priceOnEnquiry || priceBlank ? null : Number(form.price);
  const description = form.desc.trim();
  const images = normalizeImages(form, name);
  const categoryId = form.cat || "";
  return {
    existing,
    name,
    price,
    priceOnEnquiry,
    priceBlank,
    description,
    images,
    categoryId,
  };
}

export function productDraft(form, catalog, input) {
  const { existing, name, price, description, images, categoryId } = input;
  const oldPrice = Number(form.oldPrice);
  const stockNumber = Number(form.stock);
  const used = new Set(
    catalog.products
      .filter((item) => item.id !== existing?.id)
      .map((item) => item.id),
  );
  const id = existing?.id || uniqueId(name, used);
  const collections = [
    ...new Set((form.collections || []).filter(Boolean)),
  ];

  const product = {
    ...(existing || {}),
    id,
    name,
    slug: existing?.slug || id,
    sku: existing?.sku || nextSku(catalog.products),
    description,
    category: categoryId,
    collections,
    images,
    material: form.metal.trim() || null,
    plating: existing?.plating ?? null,
    purity: form.purity.trim() || null,
    weight: form.weight.trim() || null,
    gemstones: existing?.gemstones ?? [],
    variants: existing?.variants ?? [],
    price,
    oldPrice:
      String(form.oldPrice ?? "").trim() !== "" &&
      Number.isFinite(oldPrice) &&
      oldPrice >= 0
        ? oldPrice
        : null,
    stock:
      String(form.stock ?? "").trim() === "" || !Number.isFinite(stockNumber)
        ? null
        : Math.max(0, Math.floor(stockNumber)),
    badge: form.badge.trim() || null,
    published: Boolean(form.published),
    featured: Boolean(form.featured),
    trending: Boolean(form.trending),
    newArrival: Boolean(form.newArrival),
    createdAt: existing?.createdAt || today(),
    seo: existing?.seo ?? { title: null, description: null },
  };

  function mutate(candidate) {
    candidate.products = existing
      ? candidate.products.map((item) =>
          item.id === existing.id ? product : item,
        )
      : [...candidate.products, product];
  }

  return { id, product, mutate };
}

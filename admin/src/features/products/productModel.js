import { slugify, today } from "../../lib/format.js";
import { nextSku, uniqueId } from "../../lib/ids.js";

export function productForEdit(product, collections) {
  const collectionName =
    collections.find((c) => c.id === product.collections?.[0])?.name ||
    product.collections?.[0] ||
    "";
  return {
    editId: product.id,
    name: product.name || "",
    cat: product.category || "",
    price: product.price ?? "",
    oldPrice: product.oldPrice ?? "",
    metal: product.material || "",
    weight: product.weight ?? "",
    purity: product.purity || "",
    badge: product.badge || "",
    collection: collectionName,
    stock: product.stock == null ? "" : String(product.stock),
    imageUrl: product.images?.[0]?.url || "",
    desc: product.description || "",
  };
}

export function productInput(form, catalog) {
  const existing = form.editId ? catalog.products.find((item) => item.id === form.editId) : null;
  const name = form.name.trim();
  const price = Number(form.price);
  const description = form.desc.trim();
  const imageUrl = form.imageUrl.trim() || existing?.images?.[0]?.url || "";
  const categoryId = form.cat || catalog.categories[0]?.id || "rings";
  return { existing, name, price, description, imageUrl, categoryId };
}

export function productDraft(form, catalog, input) {
  const { existing, name, price, description, imageUrl, categoryId } = input;
  const collectionName = form.collection.trim();
  const oldPrice = Number(form.oldPrice);
  const stockNumber = Number(form.stock);
  const badge = form.badge.trim() || null;
  const used = new Set(
    catalog.products
      .filter((item) => item.id !== existing?.id)
      .map((item) => item.id),
  );
  const id = existing?.id || uniqueId(name, used);
  const collectionId = slugify(collectionName);

  const product = {
    id,
    name,
    slug: existing?.slug || id,
    sku: existing?.sku || nextSku(catalog.products),
    description,
    category: categoryId,
    collections: [],
    images: [{ url: imageUrl, alt: name }],
    material: form.metal.trim() || null,
    plating: existing?.plating ?? null,
    purity: form.purity.trim() || null,
    weight: form.weight.trim() || null,
    gemstones: existing?.gemstones ?? [],
    variants: existing?.variants ?? [],
    price,
    oldPrice: Number.isFinite(oldPrice) && oldPrice > 0 ? oldPrice : null,
    stock:
      String(form.stock ?? "").trim() === "" || !Number.isFinite(stockNumber)
        ? null
        : Math.max(0, Math.floor(stockNumber)),
    badge,
    published: existing?.published ?? true,
    featured:
      Boolean(existing?.featured) ||
      /featured|bestseller|signature|icon|premium|most loved|collection/i.test(badge || ""),
    trending: Boolean(existing?.trending) || /trending/i.test(badge || ""),
    newArrival: Boolean(existing?.newArrival) || /new/i.test(badge || ""),
    createdAt: existing?.createdAt || today(),
    seo: existing?.seo ?? { title: null, description: null },
  };

  function mutate(candidate) {
    let category = candidate.categories.find((item) => item.id === categoryId);
    if (!category) {
      category = {
        id: categoryId,
        name: categoryId,
        slug: categoryId,
        description: "",
        image: { url: imageUrl, alt: categoryId },
        published: true,
      };
      candidate.categories.push(category);
    }
    let collection = null;
    if (collectionName) {
      collection = candidate.collections.find(
        (item) => item.id === collectionId || item.name.toLowerCase() === collectionName.toLowerCase(),
      );
      if (!collection) {
        collection = {
          id: collectionId,
          name: collectionName,
          slug: collectionId,
          description: "",
          image: { url: imageUrl, alt: collectionName },
          published: true,
        };
        candidate.collections.push(collection);
      }
    }
    product.collections = collection ? [collection.id] : [];
    candidate.products = existing
      ? candidate.products.map((item) => (item.id === existing.id ? product : item))
      : [...candidate.products, product];
  }

  return { id, product, mutate };
}

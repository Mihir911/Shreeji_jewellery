import { slugify } from "./format.js";

export function uniqueId(base, used) {
  let id = slugify(base) || "item";
  if (!used.has(id)) return id;
  let index = 2;
  while (used.has(id + "-" + index)) index++;
  return id + "-" + index;
}

export function nextSku(products) {
  const used = new Set(products.map((p) => String(p.sku)));
  let sku;
  do {
    sku = "AUR-" + Date.now().toString(36).toUpperCase();
  } while (used.has(sku));
  return sku;
}

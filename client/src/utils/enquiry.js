export function validSite(value) {
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash &&
      u.pathname === "/" &&
      !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[|0\.)/.test(
        u.hostname,
      ) &&
      u.hostname.includes(".") &&
      !u.hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}
export function whatsappLink(number, message) {
  if (!/^[1-9]\d{7,14}$/.test(number || "")) return null;
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
}
export function productLink(product, site) {
  const base = validSite(site)
    ? site
    : typeof window === "undefined"
      ? ""
      : window.location.origin;
  try {
    return new URL("/products/" + product.slug + "/", base).href;
  } catch {
    return "/products/" + product.slug + "/";
  }
}
export function productEnquiryLink(product, number, site, variant) {
  return whatsappLink(
    number,
    "Hi Shreeji Jewellers, I would like to know more about " +
      product.name +
      (variant ? " (" + variant + ")" : "") +
      ".\n" +
      productLink(product, site),
  );
}
export function enquiryLink(items, products, number, site) {
  if (!/^[1-9]\d{7,14}$/.test(number || "") || !validSite(site))
    throw Error(
      "Enquiries are unavailable: the business contact configuration needs attention.",
    );
  if (!items.length) throw Error("Select a product first.");
  const lines = items.map((item) => {
    const p = products.find((p) => p.id === item.id);
    if (!p) throw Error("A selected product is no longer available.");
    const variant = p.variants.find((v) => v.id === item.variant);
    if (p.variants.length && !variant)
      throw Error("Select a variant for " + p.name);
    return `Product Name: ${p.name}\nProduct Code: ${p.sku}${variant ? "\nSelected Variant: " + variant.label : ""}\nProduct Link: ${new URL("/products/" + p.slug + "/", site).href}`;
  });
  const message =
    "Hello! I would like to enquire about these pieces.\n\n" +
    lines.join("\n\n") +
    "\n\nCould you please share the current price and availability, and how I can visit or contact the store?\n\nThank you!";
  const url =
    "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  if (url.length > 7000)
    throw Error(
      "This enquiry is too long. Please send fewer products at a time.",
    );
  return url;
}

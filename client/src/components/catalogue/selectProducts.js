export function selectProducts(products, params) {
  const q = (params.get("q") || "").trim().toLowerCase();
  const sort = params.get("sort") || "featured";
  return products
    .filter(
      (p) =>
        [p.name, p.description, p.sku].join(" ").toLowerCase().includes(q) &&
        (!params.get("category") || p.category === params.get("category")) &&
        (!params.get("collection") ||
          p.collections.includes(params.get("collection"))) &&
        (!params.get("material") || p.material === params.get("material")),
    )
    .sort((a, b) => {
      switch (sort) {
        case "new":
          return (b.createdAt || "").localeCompare(a.createdAt || "");
        case "name":
          return a.name.localeCompare(b.name);
        case "low":
        case "high":
          return a.price === null
            ? b.price === null
              ? 0
              : 1
            : b.price === null
              ? -1
              : (a.price - b.price) * (sort === "high" ? -1 : 1);
        case "featured":
        default:
          return (
            (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
            a.name.localeCompare(b.name)
          );
      }
    });
}

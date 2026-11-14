export function loadSelections(storage, products) {
  try {
    const raw = storage.getItem("aurelia-v1");
    if (!raw) return { wishlist: [], basket: [], notice: "" };
    const value = JSON.parse(raw);
    if (
      value.version !== 1 ||
      !Array.isArray(value.wishlist) ||
      !Array.isArray(value.basket)
    )
      throw Error("Invalid saved selections");
    const wishlist = value.wishlist.filter(
      (id) => typeof id === "string" && products.some((p) => p.id === id),
    );
    const basket = value.basket.filter(
      (x) =>
        x &&
        Object.keys(x).every((k) => ["id", "variant"].includes(k)) &&
        products.some(
          (p) =>
            p.id === x.id &&
            (!p.variants.length
              ? x.variant === null
              : p.variants.some((v) => v.id === x.variant)),
        ),
    );
    return {
      wishlist,
      basket,
      notice:
        wishlist.length !== value.wishlist.length ||
        basket.length !== value.basket.length
          ? "Some saved selections are no longer available and were removed."
          : "",
    };
  } catch {
    return {
      wishlist: [],
      basket: [],
      notice:
        "Saved selections could not be loaded. Your previous stored data has not been overwritten.",
    };
  }
}
export function saveSelections(storage, wishlist, basket) {
  try {
    storage.setItem(
      "aurelia-v1",
      JSON.stringify({ version: 1, wishlist, basket }),
    );
    return "";
  } catch {
    return "Selections are available in this tab but could not be saved on this device.";
  }
}

import { saveSelections } from "../utils/storage.js";

export function useSelections({
  wishlist,
  basket,
  setWishlist,
  setBasket,
  setNotice,
  variant,
}) {
  function persist(w, b) {
    setWishlist(w);
    setBasket(b);
    let storage;
    try {
      storage = window.localStorage;
    } catch {}
    setNotice(saveSelections(storage, w, b));
  }
  function wish(p) {
    try {
      persist(
        wishlist.includes(p.id)
          ? wishlist.filter((id) => id !== p.id)
          : [...wishlist, p.id],
        basket,
      );
    } catch {
      setNotice("Storage is unavailable.");
    }
  }
  function add(p) {
    if (p.variants.length && !variant)
      return setNotice("Choose a variant first.");
    const row = { id: p.id, variant: p.variants.length ? variant : null };
    if (!basket.some((x) => x.id === row.id && x.variant === row.variant))
      try {
        persist(wishlist, [...basket, row]);
        setNotice("Added to your enquiry basket.");
      } catch {
        setNotice("Could not save this selection.");
      }
  }
  return { persist, wish, add };
}

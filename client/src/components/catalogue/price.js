export const price = (p) =>
  p.price === null
    ? "Price on enquiry"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(p.price);

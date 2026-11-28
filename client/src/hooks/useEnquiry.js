import { enquiryLink, productEnquiryLink } from "../utils/enquiry.js";
import { AI_KEYWORDS } from "../app/constants.js";
import { price } from "../components/catalogue/price.js";

export function useEnquiry({
  products,
  categories,
  number,
  site,
  variant,
  aiInput,
  setNotice,
  setAiInput,
  setAiLog,
}) {
  function enquire(items) {
    try {
      const url = enquiryLink(items, products, number, site);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setNotice(e.message);
    }
  }
  function enquireProduct(p) {
    if (p.variants.length && !variant)
      return setNotice("Choose a variant first.");
    const direct = productEnquiryLink(
      p,
      number,
      site,
      p.variants.find((v) => v.id === variant)?.label,
    );
    if (direct) {
      window.open(direct, "_blank", "noopener,noreferrer");
      return;
    }
    enquire([{ id: p.id, variant: variant || null }]);
  }
  function askAI(e) {
    e.preventDefault();
    const raw = aiInput.trim();
    if (!raw) return;
    const q = raw.toLowerCase();
    let rec = [];
    const budget = q.match(/(?:under|below|budget|less than)\s*₹?\s*([\d,]+)/i);
    if (budget) {
      const limit = Number(budget[1].replace(/,/g, ""));
      rec = products
        .filter((p) => typeof p.price === "number" && p.price <= limit)
        .sort((a, b) => b.price - a.price);
    }
    if (!rec.length) {
      const term = AI_KEYWORDS.find((t) => q.includes(t));
      if (term)
        rec = products.filter((p) =>
          (
            categories.find((c) => c.id === p.category)?.name ||
            p.category ||
            ""
          )
            .toLowerCase()
            .includes(term),
        );
    }
    if (!rec.length && /gift|birthday|anniversary|wedding/.test(q))
      rec = [...products].sort(
        (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
      );
    if (!rec.length) rec = products.slice(0, 3);
    const answer = rec.length
      ? "I recommend " +
        rec
          .slice(0, 3)
          .map((p) => p.name + " (" + price(p) + ")")
          .join(", ") +
        "."
      : "The catalogue is being prepared. Please ask us on WhatsApp for current designs.";
    setAiLog((log) => [...log, { q: raw, a: answer }]);
    setAiInput("");
  }
  return { enquire, enquireProduct, askAI };
}

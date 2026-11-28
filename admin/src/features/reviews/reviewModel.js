import { uniqueId } from "../../lib/ids.js";

export function reviewInput(form) {
  return {
    name: form.rName.trim(),
    city: form.rCity.trim(),
    text: form.rText.trim(),
    rating: Number(form.rRating) || 5,
  };
}

export function reviewDraft(input, catalog) {
  const used = new Set(catalog.homepage.reviews.map((item) => item.id));
  const id = uniqueId("review-" + input.name, used);
  return {
    id,
    review: {
      id,
      name: input.name,
      city: input.city,
      text: input.text,
      rating: input.rating,
    },
  };
}

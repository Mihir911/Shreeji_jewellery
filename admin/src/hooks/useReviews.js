import { emptyReviewForm } from "../app/constants.js";
import { reviewDraft, reviewInput } from "../features/reviews/reviewModel.js";

export function useReviews({ catalog, reviewForm, setReviewForm, toast, saveHomepage }) {
  async function addReview(event) {
    event.preventDefault();
    const input = reviewInput(reviewForm);
    if (!input.name || !input.text || !input.city) return toast("Name, city and review required");

    const draft = reviewDraft(input, catalog);
    const saved = await saveHomepage((homepage) => {
      homepage.reviews.unshift(draft.review);
    }, "Added review: " + input.name);
    if (saved) setReviewForm(emptyReviewForm);
  }

  async function removeReview(id) {
    if (!confirm("Remove this review from MongoDB?")) return;
    await saveHomepage(
      (homepage) => {
        homepage.reviews = homepage.reviews.filter((item) => item.id !== id);
      },
      "Removed review",
    );
  }

  return { addReview, removeReview };
}

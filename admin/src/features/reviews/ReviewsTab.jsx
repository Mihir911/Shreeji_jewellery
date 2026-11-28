import ReviewForm from "./ReviewForm.jsx";
import ReviewItem from "./ReviewItem.jsx";

export default function ReviewsTab({ reviews, reviewForm, saving, setReviewForm, addReview, removeReview }) {
  return (
    <section className="tabpage on" id="reviewsTab">
      <div className="grid">
        <ReviewForm form={reviewForm} saving={saving} setForm={setReviewForm} onSave={addReview} />
        <div className="panel">
          <h3>Customer Reviews</h3>
          <div id="reviewList">
            {reviews.length ? reviews.map((review) => (
              <ReviewItem key={review.id} review={review} onRemove={removeReview} />
            )) : <div className="empty">No reviews yet.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

import { esc, stars } from "../../lib/format.js";

export default function ReviewItem({ review, onRemove }) {
  return (
    <div className="listitem">
      <b>{esc(review.name)} — {esc(review.city)}</b>
      <small>{stars(review.rating)}</small>
      <p>{esc(review.text)}</p>
      <button className="small danger" onClick={() => onRemove(review.id)}>Remove</button>
    </div>
  );
}

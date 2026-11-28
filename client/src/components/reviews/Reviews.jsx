import React, { useEffect, useState } from "react";

function Reviews({ reviews }) {
  const [index, setIndex] = useState(0);
  const [perView, setPerView] = useState(3);
  useEffect(() => {
    const resize = () =>
      setPerView(
        window.innerWidth <= 650 ? 1 : window.innerWidth <= 1050 ? 2 : 3,
      );
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const max = Math.max(0, reviews.length - perView);
  useEffect(() => setIndex((i) => Math.min(i, max)), [max]);
  useEffect(() => {
    if (
      reviews.length <= perView ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => setIndex((i) => (i >= max ? 0 : i + 1)),
      4800,
    );
    return () => clearInterval(timer);
  }, [max, perView, reviews.length]);
  if (!reviews.length) return null;
  return (
    <>
      <div className="review-track-wrap">
        <div
          className="review-track"
          style={{
            "--per": perView,
            transform: `translateX(calc(-${index} * ((100% + 18px) / var(--per))))`,
          }}
        >
          {reviews.map((r) => (
            <article className="review-card" key={r.id || r.name}>
              <div className="stars" aria-label="Five star rating">
                {"★".repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}
              </div>
              <p>“{r.text}”</p>
              <b>{r.name}</b>
              <small>{r.city}</small>
            </article>
          ))}
        </div>
      </div>
      <div className="review-controls">
        <button
          onClick={() => setIndex((i) => (i <= 0 ? max : i - 1))}
          aria-label="Previous review"
          type="button"
        >
          ←
        </button>
        <button
          onClick={() => setIndex((i) => (i >= max ? 0 : i + 1))}
          aria-label="Next review"
          type="button"
        >
          →
        </button>
      </div>
    </>
  );
}

export default Reviews;

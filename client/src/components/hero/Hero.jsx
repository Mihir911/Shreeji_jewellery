import React, { useEffect, useRef, useState } from "react";
import { Image } from "../common/Image.jsx";

function Hero({ banners }) {
  const [index, setIndex] = useState(0);
  const imgRef = useRef(null);
  useEffect(() => {
    if (
      banners.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % banners.length),
      6500,
    );
    return () => clearInterval(timer);
  }, [banners.length]);
  useEffect(() => {
    if (imgRef.current) imgRef.current.style.transform = "";
  }, [index]);
  useEffect(() => {
    if (
      window.matchMedia("(pointer:coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const move = (e) => {
      const el = imgRef.current;
      if (!el || window.innerWidth <= 900) return;
      const dx = (e.clientX / window.innerWidth - 0.5) * 10;
      const dy = (e.clientY / window.innerHeight - 0.5) * 10;
      el.style.transform = `scale(1.04) translate(${dx}px,${dy}px)`;
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  if (!banners.length)
    return (
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow light">SHREEJI JEWELLERS • JEWELLERY DISCOVERY</div>
          <h1>
            Made for now.
            <br />
            Kept for always.
          </h1>
          <p>Discover your next treasured piece.</p>
          <div className="hero-cta">
            <a className="btn cream" href="/shop/">
              Explore the catalogue
            </a>
            <a className="btn ghost" href="/contact/">
              Book an appointment
            </a>
          </div>
        </div>
        <div className="scroll-ring" aria-hidden="true" />
      </section>
    );
  const b = banners[index];
  return (
    <section className="hero">
      <Image
        key={b.id}
        image={b.image}
        eager
        className="hero-parallax"
        imgRef={imgRef}
      />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="eyebrow light">{b.eyebrow}</div>
        <h1>{b.title}</h1>
        <p>{b.subtitle}</p>
        <div className="hero-cta">
          <a className="btn cream" href={b.path}>
            {b.cta}
          </a>
          <a className="btn ghost" href="/contact/">
            Book an appointment
          </a>
        </div>
        <form className="hero-search" action="/shop/">
          <input
            aria-label="Search jewellery"
            name="q"
            placeholder="Search rings, earrings, necklaces..."
          />
          <button type="submit">Search</button>
        </form>
        {banners.length > 1 && (
          <div className="hero-dots" aria-label="Banner selection">
            {banners.map((x, i) => (
              <button
                key={x.id}
                aria-label={"Show banner " + (i + 1)}
                className={index === i ? "on" : ""}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="scroll-ring" aria-hidden="true" />
    </section>
  );
}

export default Hero;

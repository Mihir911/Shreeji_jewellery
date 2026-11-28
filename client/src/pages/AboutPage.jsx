import React from "react";
import { Image } from "../components/common/Image.jsx";

function AboutPage({ homepage }) {
  return (
    <>
      <section className="pagehero reveal">
        <div className="eyebrow">Our story</div>
        <h1>Made to be remembered.</h1>
      </section>
      <section className="section">
        <div className="about-grid">
          <Image image={homepage.editorial.image} className="reveal-left" />
          <div className="about-copy reveal-right">
            <div className="eyebrow">A modern jewellery house</div>
            <h2>Precision, warmth and everyday elegance.</h2>
            <p>
              Shreeji Jewellers brings together contemporary silhouettes, thoughtful
              detailing and a considered jewellery discovery experience.
            </p>
            <p>{homepage.editorial.description}</p>
            <a className="btn" href="/shop/">
              Discover jewellery
            </a>
            <div className="numbers">
              <div className="number">
                <b>01</b>
                <span>Discover curated designs</span>
              </div>
              <div className="number">
                <b>02</b>
                <span>Save your favourites</span>
              </div>
              <div className="number">
                <b>03</b>
                <span>Enquire on WhatsApp</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default AboutPage;

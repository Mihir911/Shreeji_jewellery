import React from "react";
import { Image } from "../components/common/Image.jsx";

function EnquiryPage({ products, basket, wishlist, persist, enquire, setNotice }) {
  return (
    <section className="section">
      <h1>A little closer.</h1>
      <p>
        Your enquiry basket. The owner will confirm prices, availability and
        store visiting details on WhatsApp.
      </p>
      {basket.map((x, i) => {
        const p = products.find((p) => p.id === x.id);
        return (
          p && (
            <article className="basket-row" key={x.id + ":" + x.variant}>
              <a className="basket-image" href={"/products/" + p.slug + "/"}>
                <Image image={p.images[0]} />
              </a>
              <a href={"/products/" + p.slug + "/"}>{p.name}</a>
              {p.variants.length > 0 && (
                <label>
                  Variant for {p.name}
                  <select
                    value={x.variant || ""}
                    onChange={(e) => {
                      const next = basket.map((item, j) =>
                        j === i ? { ...item, variant: e.target.value } : item,
                      );
                      if (
                        new Set(
                          next.map((item) => item.id + ":" + item.variant),
                        ).size !== next.length
                      )
                        return setNotice(
                          "That variant is already in your basket.",
                        );
                      persist(wishlist, next);
                    }}
                  >
                    {p.variants.map((v) => (
                      <option value={v.id} key={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                onClick={() => {
                  try {
                    persist(
                      wishlist,
                      basket.filter((_, j) => i !== j),
                    );
                  } catch {
                    setNotice("Storage unavailable.");
                  }
                }}
              >
                Remove
              </button>
            </article>
          )
        );
      })}
      {basket.length ? (
        <button className="btn" onClick={() => enquire(basket)}>
          Send combined WhatsApp enquiry
        </button>
      ) : (
        <p>Your enquiry basket is empty.</p>
      )}
    </section>
  );
}

export default EnquiryPage;

import React from "react";
import { Image } from "../common/Image.jsx";
import { price } from "./price.js";

function ProductCard({ p, categories, wishlist, wish }) {
  return (
    <article className="product-card reveal">
      <a className="product-image" href={"/products/" + p.slug + "/"}>
        <Image image={p.images[0]} />
        <span className="product-badge">
          {p.badge || (p.newArrival ? "New" : "Shreeji")}
        </span>
        <span className="quick">View product</span>
      </a>
      <div className="product-info">
        <small className="meta">
          {[
            categories.find((c) => c.id === p.category)?.name,
            p.material,
            p.purity,
          ]
            .filter(Boolean)
            .join(" • ")}
        </small>
        <h3>
          <a href={"/products/" + p.slug + "/"}>{p.name}</a>
        </h3>
        <p>
          {price(p)}
          {typeof p.oldPrice === "number" && p.oldPrice > (p.price ?? 0) && (
            <s className="old">{price({ ...p, price: p.oldPrice })}</s>
          )}
        </p>
        <button
          className="save-piece"
          aria-pressed={wishlist.includes(p.id)}
          onClick={() => wish(p)}
        >
          {wishlist.includes(p.id) ? "♥ Saved" : "♡ Save"}
        </button>
        <a className="add" href={"/products/" + p.slug + "/"}>
          Choose & enquire
        </a>
      </div>
    </article>
  );
}

export default ProductCard;

import React from "react";
import ProductCard from "./ProductCard.jsx";

function ProductGrid({ list, categories, wishlist, wish }) {
  return list.length ? (
    <div className="product-grid">
      {list.map((p) => (
        <ProductCard
          key={p.id}
          p={p}
          categories={categories}
          wishlist={wishlist}
          wish={wish}
        />
      ))}
    </div>
  ) : (
    <p className="empty">No pieces to show yet. Please check back soon.</p>
  );
}

export default ProductGrid;

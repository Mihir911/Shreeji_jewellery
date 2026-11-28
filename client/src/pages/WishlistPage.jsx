import React from "react";
import ProductGrid from "../components/catalogue/ProductGrid.jsx";

function WishlistPage({ products, categories, wishlist, wish }) {
  return (
    <section className="section">
      <h1>Your favourites.</h1>
      <ProductGrid
        list={products.filter((p) => wishlist.includes(p.id))}
        categories={categories}
        wishlist={wishlist}
        wish={wish}
      />
    </section>
  );
}

export default WishlistPage;

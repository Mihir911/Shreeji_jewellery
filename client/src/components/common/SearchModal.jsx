import React from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap.js";
import { Image } from "./Image.jsx";

function SearchModal({ products, searchText, setSearchText, setSearch }) {
  const dialogRef = useFocusTrap(true, "input");
  return (
    <div
      ref={dialogRef}
      className="search-modal on"
      role="dialog"
      aria-modal="true"
      aria-label="Search jewellery"
    >
      <div className="search-card">
        <div className="search-top">
          <h3>Find your piece.</h3>
          <button
            className="iconbtn"
            type="button"
            aria-label="Close search"
            onClick={() => setSearch(false)}
          >
            ×
          </button>
        </div>
        <div className="searchbar">
          <input
            autoFocus
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Rings, earrings, necklaces, product code..."
            aria-label="Search products"
          />
          <a className="btn" href="/shop/" onClick={() => setSearch(false)}>
            Browse all
          </a>
        </div>
        {searchText.trim() ? (
          <div className="search-results">
            {products
              .filter((p) =>
                (p.name + " " + p.sku + " " + (p.material || ""))
                  .toLowerCase()
                  .includes(searchText.trim().toLowerCase()),
              )
              .slice(0, 6)
              .map((p) => (
                <a
                  className="search-result"
                  key={p.id}
                  href={"/products/" + p.slug + "/"}
                  onClick={() => setSearch(false)}
                >
                  <Image image={p.images[0]} />
                  <div>
                    <h4>{p.name}</h4>
                    <small>{p.sku}</small>
                  </div>
                </a>
              ))}
            {!products.some((p) =>
              (p.name + " " + p.sku + " " + (p.material || ""))
                .toLowerCase()
                .includes(searchText.trim().toLowerCase()),
            ) && <p className="search-empty">No matching pieces yet.</p>}
          </div>
        ) : (
          <p className="search-empty">
            Start typing to search the catalogue by name, material or
            product code.
          </p>
        )}
      </div>
    </div>
  );
}

export default SearchModal;

import React from "react";
import { Image } from "../components/common/Image.jsx";
import ProductGrid from "../components/catalogue/ProductGrid.jsx";
import { price } from "../components/catalogue/price.js";

function ProductPage({
  product,
  products,
  categories,
  path,
  site,
  wishlist,
  wish,
  add,
  variant,
  setVariant,
  photo,
  setPhoto,
  enquireProduct,
  setNotice,
}) {
  return (
    <section className="section">
      <nav aria-label="Breadcrumb">
        <a href="/shop/">Jewellery</a> /{" "}
        <a
          href={
            "/categories/" +
            categories.find((c) => c.id === product.category).slug +
            "/"
          }
        >
          {categories.find((c) => c.id === product.category).name}
        </a>{" "}
        / {product.name}
      </nav>
      <div className="detail">
        <div>
          <Image image={product.images[photo] || product.images[0]} eager />
          <div className="thumbnails">
            {product.images.map((i, index) => (
              <button
                key={i.url + index}
                aria-label={"View image " + (index + 1)}
                aria-pressed={photo === index}
                onClick={() => setPhoto(index)}
              >
                <Image image={i} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <small>{product.sku}</small>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <p>{price(product)}</p>
          <dl>
            {["material", "plating", "purity", "weight"]
              .filter((k) => product[k])
              .map((k) => (
                <React.Fragment key={k}>
                  <dt>{k}</dt>
                  <dd>{product[k]}</dd>
                </React.Fragment>
              ))}
            {product.gemstones.length > 0 && (
              <>
                <dt>Gemstones</dt>
                <dd>{product.gemstones.join(", ")}</dd>
              </>
            )}
          </dl>
          {product.variants.length > 0 && (
            <label>
              Choose a variant
              <select
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
              >
                <option value="">Select an option</option>
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="actions">
            <button onClick={() => wish(product)}>♡ Save piece</button>
            <button onClick={() => add(product)}>Add to enquiry</button>
            <button className="btn" onClick={() => enquireProduct(product)}>
              Enquire on WhatsApp
            </button>
            <button
              onClick={async () => {
                const url = new URL(path, site || window.location.origin)
                  .href;
                try {
                  if (navigator.share)
                    await navigator.share({ title: product.name, url });
                  else await navigator.clipboard.writeText(url);
                  setNotice("Product link ready to share: " + url);
                } catch {
                  setNotice("Copy this link: " + url);
                }
              }}
            >
              Share / copy link
            </button>
          </div>
        </div>
      </div>
      <h2>You may also like.</h2>
      <ProductGrid
        list={products
          .filter(
            (p) => p.id !== product.id && p.category === product.category,
          )
          .slice(0, 4)}
        categories={categories}
        wishlist={wishlist}
        wish={wish}
      />
    </section>
  );
}

export default ProductPage;

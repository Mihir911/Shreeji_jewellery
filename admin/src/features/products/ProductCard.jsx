import { PLACEHOLDER } from "../../app/constants.js";
import { esc, money } from "../../lib/format.js";

export default function ProductCard({ product, categoryName, onEdit, onRemove }) {
  const image = product.images?.[0]?.url || PLACEHOLDER;
  return (
    <article className="card">
      <img src={image} alt={esc(product.name)} loading="lazy" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDER; }} />
      <div className="cardc">
        <small>{esc(categoryName)} • {esc(product.purity || "")} {product.published === false ? "• Hidden" : ""}</small>
        <h4>{esc(product.name)}</h4>
        <div className="price">
          {product.price === null ? "Price on enquiry" : money(product.price)}
          {typeof product.price === "number" && typeof product.oldPrice === "number" && product.oldPrice > product.price ? <s className="old">{money(product.oldPrice)}</s> : null}
        </div>
        <div className="rowbtns">
          <button className="small" onClick={() => onEdit(product.id)}>Edit</button>
          <button className="small danger" onClick={() => onRemove(product.id)}>Remove</button>
        </div>
      </div>
    </article>
  );
}

import { money } from "../../lib/format.js";

export default function StatusStats({ products, reviews }) {
  return (
    <div className="stats">
      <div className="stat"><small>Products</small><b>{products.length}</b></div>
      <div className="stat"><small>Catalogue Value</small><b>{money(products.reduce((sum, product) => sum + Number(product.price || 0), 0))}</b></div>
      <div className="stat"><small>Customer Leads</small><b>0</b></div>
      <div className="stat"><small>Reviews</small><b>{reviews.length}</b></div>
    </div>
  );
}

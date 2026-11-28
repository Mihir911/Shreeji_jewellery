import { CLEAR_STYLE, PLACEHOLDER } from "../../app/constants.js";

export default function ProductForm({ form, categoryOptions, preview, saving, setForm, onSave, onUpload, onClear }) {
  const setField = (field, value) => setForm({ ...form, [field]: value });
  return (
    <div className="panel">
      <h3>{form.editId ? "Edit Product" : "Add Product"}</h3>
      <form onSubmit={onSave}>
        <label htmlFor="name">Product Name</label>
        <input id="name" value={form.name} onChange={(e) => setField("name", e.target.value)} autoComplete="off" />
        <label htmlFor="cat">Category</label>
        <select id="cat" value={form.cat} onChange={(e) => setField("cat", e.target.value)}>
          {categoryOptions.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <label htmlFor="price">Price ₹</label>
        <input id="price" type="number" min="0" step="0.01" inputMode="decimal" value={form.price} onChange={(e) => setField("price", e.target.value)} />
        <label htmlFor="oldPrice">Old Price ₹</label>
        <input id="oldPrice" type="number" min="0" step="0.01" inputMode="decimal" value={form.oldPrice} onChange={(e) => setField("oldPrice", e.target.value)} />
        <label htmlFor="metal">Metal</label>
        <input id="metal" list="metal-options" maxLength="100" placeholder="Choose or type your own" autoComplete="off" value={form.metal} onChange={(e) => setField("metal", e.target.value)} />
        <datalist id="metal-options"><option value="Yellow Gold" /><option value="Rose Gold" /><option value="White Gold" /><option value="Platinum" /><option value="Silver" /><option value="Sterling Silver" /></datalist>
        <label htmlFor="weight">Weight</label>
        <input id="weight" maxLength="100" placeholder="e.g. 4.2 g" autoComplete="off" value={form.weight} onChange={(e) => setField("weight", e.target.value)} />
        <label htmlFor="purity">Purity</label>
        <input id="purity" maxLength="100" placeholder="e.g. 14KT, 18KT, 916" autoComplete="off" value={form.purity} onChange={(e) => setField("purity", e.target.value)} />
        <label htmlFor="badge">Badge / Tag</label>
        <input id="badge" placeholder="New / Bestseller / Featured" autoComplete="off" value={form.badge} onChange={(e) => setField("badge", e.target.value)} />
        <label htmlFor="collection">Collection</label>
        <input id="collection" placeholder="Celeste" autoComplete="off" value={form.collection} onChange={(e) => setField("collection", e.target.value)} />
        <label htmlFor="stock">Stock</label>
        <input id="stock" type="number" min="0" step="1" inputMode="numeric" value={form.stock} onChange={(e) => setField("stock", e.target.value)} />
        <label htmlFor="file">Upload Image</label>
        <input id="file" type="file" accept="image/*" onChange={onUpload} />
        <div className="preview" style={{ display: preview ? "block" : "none" }}>
          <img src={preview || PLACEHOLDER} alt="Selected product preview" />
        </div>
        <label htmlFor="desc">Description</label>
        <textarea id="desc" value={form.desc} onChange={(e) => setField("desc", e.target.value)} />
        <button className="btn full" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Product"}</button>
      </form>
      <button className="btn full" style={CLEAR_STYLE} onClick={onClear}>Clear Form</button>
    </div>
  );
}

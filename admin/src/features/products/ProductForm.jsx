import { CLEAR_STYLE } from "../../app/constants.js";

export default function ProductForm({
  form,
  categoryOptions,
  collectionOptions,
  saving,
  setForm,
  onSave,
  onUpload,
  onClear,
}) {
  const setField = (field, value) => setForm({ ...form, [field]: value });
  const setImages = (images) => setField("images", images);
  const updateImage = (index, field, value) =>
    setImages(
      form.images.map((image, imageIndex) =>
        imageIndex === index ? { ...image, [field]: value } : image,
      ),
    );
  const moveImage = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= form.images.length) return;
    const images = [...form.images];
    [images[index], images[target]] = [images[target], images[index]];
    setImages(images);
  };
  const removeImage = (index) =>
    setImages(form.images.filter((_, imageIndex) => imageIndex !== index));
  const toggleCollection = (collectionId, checked) =>
    setField(
      "collections",
      checked
        ? [...new Set([...form.collections, collectionId])]
        : form.collections.filter((item) => item !== collectionId),
    );

  return (
    <div className="panel">
      <h3>{form.editId ? "Edit Product" : "Add Product"}</h3>
      <form onSubmit={onSave}>
        <label htmlFor="name">Product Name</label>
        <input id="name" value={form.name} maxLength={160} onChange={(e) => setField("name", e.target.value)} autoComplete="off" />
        <label htmlFor="cat">Category</label>
        <select id="cat" value={form.cat} onChange={(e) => setField("cat", e.target.value)}>
          {categoryOptions.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <label htmlFor="price">Price ₹</label>
        <input id="price" type="number" min="0" step="0.01" inputMode="decimal" value={form.price} disabled={form.priceOnEnquiry} onChange={(e) => setField("price", e.target.value)} />
        <label className="check"><input type="checkbox" checked={form.priceOnEnquiry} onChange={(e) => setField("priceOnEnquiry", e.target.checked)} /> Price on enquiry</label>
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
        <input id="badge" maxLength={40} placeholder="New / Bestseller / Featured" autoComplete="off" value={form.badge} onChange={(e) => setField("badge", e.target.value)} />
        <fieldset className="checks">
          <legend>Collections</legend>
          {collectionOptions.length ? collectionOptions.map((collection) => (
            <label className="check" key={collection.id}>
              <input
                type="checkbox"
                checked={form.collections.includes(collection.id)}
                onChange={(e) => toggleCollection(collection.id, e.target.checked)}
              />
              {collection.name}
            </label>
          )) : <span>No collections yet. Add one in the Collections tab.</span>}
        </fieldset>
        <label htmlFor="stock">Stock</label>
        <input id="stock" type="number" min="0" step="1" inputMode="numeric" value={form.stock} onChange={(e) => setField("stock", e.target.value)} />
        <fieldset className="checks">
          <legend>Visibility</legend>
          <label className="check"><input type="checkbox" checked={form.published} onChange={(e) => setField("published", e.target.checked)} /> Published</label>
          <label className="check"><input type="checkbox" checked={form.featured} onChange={(e) => setField("featured", e.target.checked)} /> Featured</label>
          <label className="check"><input type="checkbox" checked={form.trending} onChange={(e) => setField("trending", e.target.checked)} /> Trending</label>
          <label className="check"><input type="checkbox" checked={form.newArrival} onChange={(e) => setField("newArrival", e.target.checked)} /> New arrival</label>
        </fieldset>
        <label htmlFor="file">Upload Image</label>
        <input id="file" type="file" accept="image/jpeg,image/png,image/webp" onChange={onUpload} />
        <div className="image-list">
          {form.images.map((image, index) => (
            <div className="image-row" key={`${image.url}-${index}`}>
              <img src={image.url} alt={image.alt || form.name || "Product"} />
              <input
                aria-label={`Image ${index + 1} alt text`}
                maxLength={300}
                placeholder="Describe this image"
                value={image.alt}
                onChange={(e) => updateImage(index, "alt", e.target.value)}
              />
              <div className="image-actions">
                <button type="button" className="btn" disabled={index === 0} onClick={() => moveImage(index, -1)}>Up</button>
                <button type="button" className="btn" disabled={index === form.images.length - 1} onClick={() => moveImage(index, 1)}>Down</button>
                <button type="button" className="btn" onClick={() => removeImage(index)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        <label htmlFor="desc">Description</label>
        <textarea id="desc" maxLength={10000} value={form.desc} onChange={(e) => setField("desc", e.target.value)} />
        <button className="btn full" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Product"}</button>
      </form>
      <button className="btn full" style={CLEAR_STYLE} onClick={onClear} disabled={saving}>Clear Form</button>
    </div>
  );
}

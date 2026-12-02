import ProductCard from "./ProductCard.jsx";
import ProductForm from "./ProductForm.jsx";

export default function ProductsTab({
  products,
  categories,
  collectionOptions,
  productForm,
  categoryOptions,
  saving,
  setProductForm,
  saveProduct,
  prepImage,
  resetProductForm,
  editProduct,
  removeProduct,
}) {
  return (
    <section className="tabpage on" id="productsTab">
      <div className="grid">
        <ProductForm
          form={productForm}
          categoryOptions={categoryOptions}
          collectionOptions={collectionOptions}
          saving={saving}
          setForm={setProductForm}
          onSave={saveProduct}
          onUpload={prepImage}
          onClear={resetProductForm}
        />
        <div className="panel">
          <h3>Current Products</h3>
          <div className="cards" id="cards">
            {products.length ? products.map((product) => {
              const category = categories.find((item) => item.id === product.category)?.name || product.category;
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={category}
                  onEdit={editProduct}
                  onRemove={removeProduct}
                />
              );
            }) : <div className="empty">No products in MongoDB yet. Add your first product using the form.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

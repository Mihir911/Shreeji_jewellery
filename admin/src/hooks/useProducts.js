import { emptyProductForm } from "../app/constants.js";
import { productDraft, productForEdit, productInput } from "../features/products/productModel.js";

export function useProducts({
  catalog,
  productForm,
  setProductForm,
  setPreview,
  setTab,
  toast,
  mutateCatalogue,
}) {
  function resetProductForm() {
    setProductForm({
      ...emptyProductForm,
      cat: catalog.categories[0]?.id || "",
    });
    setPreview("");
  }

  function editProduct(id) {
    const product = catalog.products.find((item) => item.id === id);
    if (!product) return;
    setProductForm(productForEdit(product, catalog.collections));
    setPreview(product.images?.[0]?.url || "");
    setTab("products");
    toast("Editing " + product.name);
    window.scrollTo({ top: 260, behavior: "smooth" });
  }

  async function saveProduct(event) {
    event.preventDefault();
    const input = productInput(productForm, catalog);
    if (!input.name) return toast("Enter product name");
    if (!Number.isFinite(input.price) || input.price <= 0) return toast("Enter a valid price");
    if (!input.description) return toast("Enter a product description");
    if (!input.imageUrl) return toast("Upload a product image first.");
    if (!/^https:\/\/res\.cloudinary\.com\//.test(input.imageUrl))
      return toast("Use a secure Cloudinary image/upload URL", 5000);

    const draft = productDraft(productForm, catalog, input);
    const saved = await mutateCatalogue(
      draft.mutate,
      (input.existing ? "Updated product: " : "Added product: ") + input.name,
    );
    if (saved) resetProductForm();
  }

  async function removeProduct(id) {
    const product = catalog.products.find((item) => item.id === id);
    if (!product || !confirm("Remove this product from MongoDB?")) return;
    await mutateCatalogue(
      (candidate) => {
        candidate.products = candidate.products.filter((item) => item.id !== id);
      },
      "Removed product: " + product.name,
    );
  }

  return { resetProductForm, editProduct, saveProduct, removeProduct };
}

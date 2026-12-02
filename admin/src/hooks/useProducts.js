import { emptyProductForm } from "../app/constants.js";
import {
  productDraft,
  productForEdit,
  productInput,
} from "../features/products/productModel.js";

export function useProducts({
  catalog,
  productForm,
  setProductForm,
  setTab,
  toast,
  mutateCatalogue,
}) {
  function resetProductForm() {
    setProductForm({
      ...emptyProductForm,
      cat: catalog.categories[0]?.id || "",
    });
  }

  function editProduct(id) {
    const product = catalog.products.find((item) => item.id === id);
    if (!product) return;
    setProductForm(productForEdit(product));
    setTab("products");
    toast("Editing " + product.name);
    window.scrollTo({ top: 260, behavior: "smooth" });
  }

  async function saveProduct(event) {
    event.preventDefault();
    const input = productInput(productForm, catalog);
    if (!input.name) return toast("Enter product name");
    if (!input.categoryId)
      return toast("Add a category before saving products.");
    if (!catalog.categories.some((item) => item.id === input.categoryId))
      return toast("Choose an existing category.");
    if (!input.priceOnEnquiry) {
      if (input.priceBlank)
        return toast("Enter a price or choose price on enquiry.");
      if (!Number.isFinite(input.price) || input.price < 0)
        return toast("Enter a valid non-negative price.");
    }
    if (!input.description) return toast("Enter a product description");
    if (!input.images.length && productForm.published)
      return toast("Upload at least one image before publishing.");
    if (input.images.some((image) => !/^https:\/\/res\.cloudinary\.com\//.test(image.url)))
      return toast("Use secure Cloudinary image URLs only.", 5000);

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
    const saved = await mutateCatalogue(
      (candidate) => {
        candidate.products = candidate.products.filter((item) => item.id !== id);
      },
      "Removed product: " + product.name,
    );
    if (saved && productForm.editId === id) resetProductForm();
  }

  return { resetProductForm, editProduct, saveProduct, removeProduct };
}

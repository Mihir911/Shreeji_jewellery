import React, { useEffect, useRef, useState } from "react";

const BASE = import.meta.env.BASE_URL || "/";
const brand = (file) => `${BASE}brand/${file}`;

const emptyCatalog = {
  products: [],
  categories: [],
  collections: [],
  homepage: {
    banners: [],
    editorial: {
      title: "Made to be remembered.",
      description: "Discover jewellery, save your favourites and talk to us about the details.",
      image: null,
    },
    reviews: [],
  },
};

const emptyProductForm = {
  editId: "",
  name: "",
  cat: "",
  price: "",
  oldPrice: "",
  metal: "",
  weight: "",
  purity: "",
  badge: "",
  collection: "",
  stock: "10",
  imageUrl: "",
  desc: "",
};

const emptyBannerForm = {
  bEyebrow: "",
  bTitle: "",
  bSubtitle: "",
  bCta: "Explore",
  bLink: "#shop",
  bImage: "",
};

const emptyReviewForm = { rName: "", rCity: "", rRating: "5", rText: "" };

const PLACEHOLDER =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="98" height="128"><rect width="98" height="128" fill="#2b2115"/><text x="49" y="70" text-anchor="middle" font-family="Georgia" font-size="11" fill="#cba55d">SHREEJI</text></svg>',
  );

const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m],
  );
const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
const today = () => new Date().toISOString().slice(0, 10);
const stars = (n) => "★".repeat(Math.max(1, Math.min(5, Number(n) || 5)));

function uniqueId(base, used) {
  let id = slugify(base) || "item";
  if (!used.has(id)) return id;
  let index = 2;
  while (used.has(id + "-" + index)) index++;
  return id + "-" + index;
}

function nextSku(products) {
  const used = new Set(products.map((p) => String(p.sku)));
  let sku;
  do {
    sku = "AUR-" + Date.now().toString(36).toUpperCase();
  } while (used.has(sku));
  return sku;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.error || "The request could not be completed.");
  return data;
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(Error("That file is not a readable image."));
      image.src = reader.result;
    };
    reader.onerror = () => reject(Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}

async function resizedImage(file, maxWidth, maxHeight, quality) {
  const image = await readImage(file);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export default function App() {
  const [session, setSession] = useState(null);
  const [catalog, setCatalog] = useState(emptyCatalog);
  const [config, setConfig] = useState({});
  const [tab, setTab] = useState("products");
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [bannerForm, setBannerForm] = useState(emptyBannerForm);
  const [reviewForm, setReviewForm] = useState(emptyReviewForm);
  const [preview, setPreview] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [status, setStatus] = useState("Connecting…");
  const [toastText, setToastText] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef(null);

  function toast(message, ms = 3200) {
    setToastText(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastText(""), ms);
  }

  async function loadCatalogue() {
    const [nextCatalog, nextConfig] = await Promise.all([
      fetchJson("/api/admin/catalogue"),
      fetchJson("/api/admin/config"),
    ]);
    setCatalog(nextCatalog);
    setConfig(nextConfig);
    setProductForm((form) => ({
      ...form,
      cat: form.cat || nextCatalog.categories[0]?.id || "",
    }));
    setStatus("Catalogue ready · MongoDB");
  }

  useEffect(() => {
    fetchJson("/api/session")
      .then((data) => {
        setSession(Boolean(data.authenticated));
        if (data.authenticated) return loadCatalogue();
        setStatus("Password required");
      })
      .catch(() => {
        setSession(false);
        setStatus("Admin service unavailable");
      });
    return () => clearTimeout(toastTimer.current);
  }, []);

  async function login(event) {
    event.preventDefault();
    try {
      setStatus("Signing in…");
      await fetchJson("/api/login", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setPassword("");
      setSession(true);
      await loadCatalogue();
      toast("Admin session opened.");
    } catch (error) {
      setStatus(error.message || "Sign-in failed");
      toast(error.message, 5000);
    }
  }

  async function logout() {
    try {
      await fetchJson("/api/logout", { method: "POST" });
    } catch {}
    setSession(false);
    setCatalog(emptyCatalog);
    setStatus("Signed out");
  }

  async function saveCatalogue(candidate, message) {
    setSaving(true);
    setStatus("Validating catalogue…");
    try {
      await fetchJson("/api/admin/validate", {
        method: "POST",
        body: JSON.stringify(candidate),
      });
      await fetchJson("/api/admin/catalogue", {
        method: "POST",
        body: JSON.stringify(candidate),
      });
      setCatalog(candidate);
      setStatus("Catalogue ready · MongoDB");
      toast(message);
      return true;
    } catch (error) {
      setStatus("Save failed");
      toast(error.message, 6000);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function mutateCatalogue(mutator, message) {
    const candidate = structuredClone(catalog);
    mutator(candidate);
    return saveCatalogue(candidate, message);
  }

  async function uploadImage(file, maxWidth, maxHeight, quality) {
    if (!file) return null;
    if (!config.cloudName || !config.uploadPreset)
      throw Error("Cloudinary upload is not configured.");
    setStatus("Uploading image to Cloudinary…");
    const previewData = await resizedImage(file, maxWidth, maxHeight, quality);
    const blob = await (await fetch(previewData)).blob();
    const body = new FormData();
    body.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
    body.append("upload_preset", config.uploadPreset);
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
      { method: "POST", body },
    );
    const data = await response.json();
    if (!response.ok) throw Error(data.error?.message || "Upload failed");
    setStatus("Catalogue ready · MongoDB");
    return { preview: previewData, url: data.secure_url };
  }

  async function prepImage(event) {
    try {
      const result = await uploadImage(event.target.files?.[0], 980, 1100, 0.8);
      if (!result) return;
      setPreview(result.preview);
      setProductForm((form) => ({ ...form, imageUrl: result.url }));
      toast("Image uploaded to Cloudinary.");
    } catch (error) {
      setStatus("Image upload failed");
      toast(error.message, 5000);
    }
  }

  async function prepBannerImage(event) {
    try {
      const result = await uploadImage(event.target.files?.[0], 1800, 1200, 0.84);
      if (!result) return;
      setBannerPreview(result.preview);
      setBannerForm((form) => ({ ...form, bImage: result.url }));
      toast("Banner uploaded to Cloudinary.");
    } catch (error) {
      setStatus("Image upload failed");
      toast(error.message, 5000);
    }
  }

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
    const collectionName =
      catalog.collections.find((c) => c.id === product.collections?.[0])?.name ||
      product.collections?.[0] ||
      "";
    setProductForm({
      editId: product.id,
      name: product.name || "",
      cat: product.category || "",
      price: product.price ?? "",
      oldPrice: product.oldPrice ?? "",
      metal: product.material || "",
      weight: product.weight ?? "",
      purity: product.purity || "",
      badge: product.badge || "",
      collection: collectionName,
      stock: product.stock == null ? "" : String(product.stock),
      imageUrl: product.images?.[0]?.url || "",
      desc: product.description || "",
    });
    setPreview(product.images?.[0]?.url || "");
    setTab("products");
    toast("Editing " + product.name);
    window.scrollTo({ top: 260, behavior: "smooth" });
  }

  async function saveProduct(event) {
    event.preventDefault();
    const form = productForm;
    const existing = form.editId
      ? catalog.products.find((item) => item.id === form.editId)
      : null;
    const name = form.name.trim();
    const price = Number(form.price);
    const description = form.desc.trim();
    const imageUrl = form.imageUrl.trim() || existing?.images?.[0]?.url || "";
    const categoryId = form.cat || catalog.categories[0]?.id || "rings";
    if (!name) return toast("Enter product name");
    if (!Number.isFinite(price) || price <= 0) return toast("Enter a valid price");
    if (!description) return toast("Enter a product description");
    if (!imageUrl) return toast("Upload a product image first.");
    if (!/^https:\/\/res\.cloudinary\.com\//.test(imageUrl))
      return toast("Use a secure Cloudinary image/upload URL", 5000);

    const collectionName = form.collection.trim();
    const oldPrice = Number(form.oldPrice);
    const stockNumber = Number(form.stock);
    const badge = form.badge.trim() || null;
    const used = new Set(
      catalog.products
        .filter((item) => item.id !== existing?.id)
        .map((item) => item.id),
    );
    const id = existing?.id || uniqueId(name, used);
    const collectionId = slugify(collectionName);

    const saved = await mutateCatalogue((candidate) => {
      let category = candidate.categories.find((item) => item.id === categoryId);
      if (!category) {
        category = {
          id: categoryId,
          name: categoryId,
          slug: categoryId,
          description: "",
          image: { url: imageUrl, alt: categoryId },
          published: true,
        };
        candidate.categories.push(category);
      }
      let collection = null;
      if (collectionName) {
        collection = candidate.collections.find(
          (item) => item.id === collectionId || item.name.toLowerCase() === collectionName.toLowerCase(),
        );
        if (!collection) {
          collection = {
            id: collectionId,
            name: collectionName,
            slug: collectionId,
            description: "",
            image: { url: imageUrl, alt: collectionName },
            published: true,
          };
          candidate.collections.push(collection);
        }
      }
      const product = {
        id,
        name,
        slug: existing?.slug || id,
        sku: existing?.sku || nextSku(catalog.products),
        description,
        category: categoryId,
        collections: collection ? [collection.id] : [],
        images: [{ url: imageUrl, alt: name }],
        material: form.metal.trim() || null,
        plating: existing?.plating ?? null,
        purity: form.purity.trim() || null,
        weight: form.weight.trim() || null,
        gemstones: existing?.gemstones ?? [],
        variants: existing?.variants ?? [],
        price,
        oldPrice: Number.isFinite(oldPrice) && oldPrice > 0 ? oldPrice : null,
        stock:
          String(form.stock ?? "").trim() === "" || !Number.isFinite(stockNumber)
            ? null
            : Math.max(0, Math.floor(stockNumber)),
        badge,
        published: existing?.published ?? true,
        featured:
          Boolean(existing?.featured) ||
          /featured|bestseller|signature|icon|premium|most loved|collection/i.test(badge || ""),
        trending: Boolean(existing?.trending) || /trending/i.test(badge || ""),
        newArrival: Boolean(existing?.newArrival) || /new/i.test(badge || ""),
        createdAt: existing?.createdAt || today(),
        seo: existing?.seo ?? { title: null, description: null },
      };
      candidate.products = existing
        ? candidate.products.map((item) => (item.id === existing.id ? product : item))
        : [...candidate.products, product];
    }, (existing ? "Updated product: " : "Added product: ") + name);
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

  async function saveHomepage(mutator, message) {
    return mutateCatalogue((candidate) => mutator(candidate.homepage), message);
  }

  async function addBanner(event) {
    event.preventDefault();
    const title = bannerForm.bTitle.trim();
    const image = bannerForm.bImage.trim();
    const link = bannerForm.bLink.trim() || "#shop";
    const path =
      link === "#shop"
        ? "/shop/"
        : link === "#collections"
          ? "/collections/"
          : link;
    if (!title || !image) return toast("Banner heading and image required");
    if (!/^https:\/\/res\.cloudinary\.com\//.test(image))
      return toast("Use a secure Cloudinary image/upload URL", 5000);
    if (!/^\/(?:shop\/|collections\/|categories\/)[a-z0-9/-]*$/.test(path))
      return toast("CTA link must be #shop, #collections or a valid catalogue path");
    const used = new Set(catalog.homepage.banners.map((item) => item.id));
    const id = uniqueId("banner-" + title, used);
    const saved = await saveHomepage((homepage) => {
      homepage.banners.push({
        id,
        title,
        eyebrow: bannerForm.bEyebrow.trim() || "SHREEJI JEWELLERS",
        subtitle: bannerForm.bSubtitle.trim() || title,
        image: { url: image, alt: title },
        cta: bannerForm.bCta.trim() || "Explore",
        path,
        published: true,
      });
    }, "Added banner: " + title);
    if (saved) {
      setBannerForm(emptyBannerForm);
      setBannerPreview("");
    }
  }

  async function removeBanner(id) {
    if (!confirm("Remove this banner from MongoDB?")) return;
    await saveHomepage(
      (homepage) => {
        homepage.banners = homepage.banners.filter((item) => item.id !== id);
      },
      "Removed banner",
    );
  }

  async function addReview(event) {
    event.preventDefault();
    const name = reviewForm.rName.trim();
    const text = reviewForm.rText.trim();
    if (!name || !text || !reviewForm.rCity.trim()) return toast("Name, city and review required");
    const used = new Set(catalog.homepage.reviews.map((item) => item.id));
    const id = uniqueId("review-" + name, used);
    const saved = await saveHomepage((homepage) => {
      homepage.reviews.unshift({
        id,
        name,
        city: reviewForm.rCity.trim(),
        text,
        rating: Number(reviewForm.rRating) || 5,
      });
    }, "Added review: " + name);
    if (saved) setReviewForm(emptyReviewForm);
  }

  async function removeReview(id) {
    if (!confirm("Remove this review from MongoDB?")) return;
    await saveHomepage(
      (homepage) => {
        homepage.reviews = homepage.reviews.filter((item) => item.id !== id);
      },
      "Removed review",
    );
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], {
      type: "application/json",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "shreeji-catalogue-backup.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function openStore() {
    if (!config.siteUrl) return toast("Storefront URL is not configured.", 4000);
    window.open(config.siteUrl, "_blank", "noopener");
  }

  if (session === null)
    return (
      <div className="login">
        <div className="loginbox">
          <div className="brand">
            <img className="brand-mark" src={brand("shreeji-logo-light.png")} alt="Shreeji Jewellers logo" />
            <img className="brand-wordmark" src={brand("shreeji-text-light.png")} alt="Shreeji Jewellers" />
          </div>
          <h1>Admin Dashboard</h1>
          <p className="muted">{status}</p>
        </div>
      </div>
    );

  if (!session)
    return (
      <div className="login">
        <div className="loginbox">
          <div className="brand">
            <img className="brand-mark" src={brand("shreeji-logo-light.png")} alt="Shreeji Jewellers logo" />
            <img className="brand-wordmark" src={brand("shreeji-text-light.png")} alt="Shreeji Jewellers" />
          </div>
          <h1>Admin Dashboard</h1>
          <p className="muted">Separate from the customer website.</p>
          {status === "Password required" || status === "Connecting…" ? null : <div className="error">{status}</div>}
          <form onSubmit={login}>
            <input
              name="password"
              type="password"
              placeholder="Password"
              required
              autoFocus
              autoComplete="current-password"
              spellCheck="false"
              aria-label="Administrator password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button className="btn full" type="submit">Open Dashboard</button>
          </form>
          <small className="muted foot">Private · authorised owner only</small>
        </div>
      </div>
    );

  const products = catalog.products || [];
  const categories = catalog.categories || [];
  const collections = catalog.collections || [];
  const banners = catalog.homepage?.banners || [];
  const reviews = catalog.homepage?.reviews || [];
  const categoryOptions = [...categories];
  if (productForm.cat && !categoryOptions.some((item) => item.id === productForm.cat))
    categoryOptions.push({ id: productForm.cat, name: productForm.cat });

  return (
    <>
      <header>
        <div className="brand">
          <img className="brand-mark" src={brand("shreeji-logo-light.png")} alt="Shreeji Jewellers logo" />
          <img className="brand-wordmark" src={brand("shreeji-text-light.png")} alt="Shreeji Jewellers" />
          <small>ADMIN</small>
        </div>
        <div className="actions">
          <button className="sync" onClick={openStore} title="Open the storefront">OPEN WEBSITE</button>
          <button className="outline" onClick={logout}>Logout</button>
        </div>
      </header>
      <main>
        <div className="hero">
          <div>
            <p className="muted" style={{ textTransform: "uppercase", letterSpacing: "1.3px", fontSize: "10px" }}>Store control room</p>
            <h1>Premium Dashboard</h1>
          </div>
          <div className="status">{status}</div>
        </div>
        <div className="note" id="adminNote">
          <b>MongoDB-backed admin:</b> Add, edit and remove products, banners and reviews here. Saves are validated by the server and stored in MongoDB.
        </div>
        <div className="stats">
          <div className="stat"><small>Products</small><b>{products.length}</b></div>
          <div className="stat"><small>Catalogue Value</small><b>{money(products.reduce((sum, product) => sum + Number(product.price || 0), 0))}</b></div>
          <div className="stat"><small>Customer Leads</small><b>0</b></div>
          <div className="stat"><small>Reviews</small><b>{reviews.length}</b></div>
        </div>
        <div className="tabs">
          {[
            ["products", "Products"],
            ["banners", "Banners"],
            ["reviews", "Reviews"],
            ["leads", "Leads"],
            ["settings", "Settings"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={"tab" + (tab === key ? " on" : "")}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "products" && (
          <section className="tabpage on" id="productsTab">
            <div className="grid">
              <div className="panel">
                <h3>{productForm.editId ? "Edit Product" : "Add Product"}</h3>
                <form onSubmit={saveProduct}>
                  <label htmlFor="name">Product Name</label>
                  <input id="name" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} autoComplete="off" />
                  <label htmlFor="cat">Category</label>
                  <select id="cat" value={productForm.cat} onChange={(e) => setProductForm({ ...productForm, cat: e.target.value })}>
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                  <label htmlFor="price">Price ₹</label>
                  <input id="price" type="number" min="0" step="0.01" inputMode="decimal" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
                  <label htmlFor="oldPrice">Old Price ₹</label>
                  <input id="oldPrice" type="number" min="0" step="0.01" inputMode="decimal" value={productForm.oldPrice} onChange={(e) => setProductForm({ ...productForm, oldPrice: e.target.value })} />
                  <label htmlFor="metal">Metal</label>
                  <input id="metal" list="metal-options" maxLength="100" placeholder="Choose or type your own" autoComplete="off" value={productForm.metal} onChange={(e) => setProductForm({ ...productForm, metal: e.target.value })} />
                  <datalist id="metal-options"><option value="Yellow Gold" /><option value="Rose Gold" /><option value="White Gold" /><option value="Platinum" /><option value="Silver" /><option value="Sterling Silver" /></datalist>
                  <label htmlFor="weight">Weight</label>
                  <input id="weight" maxLength="100" placeholder="e.g. 4.2 g" autoComplete="off" value={productForm.weight} onChange={(e) => setProductForm({ ...productForm, weight: e.target.value })} />
                  <label htmlFor="purity">Purity</label>
                  <input id="purity" maxLength="100" placeholder="e.g. 14KT, 18KT, 916" autoComplete="off" value={productForm.purity} onChange={(e) => setProductForm({ ...productForm, purity: e.target.value })} />
                  <label htmlFor="badge">Badge / Tag</label>
                  <input id="badge" placeholder="New / Bestseller / Featured" autoComplete="off" value={productForm.badge} onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })} />
                  <label htmlFor="collection">Collection</label>
                  <input id="collection" placeholder="Celeste" autoComplete="off" value={productForm.collection} onChange={(e) => setProductForm({ ...productForm, collection: e.target.value })} />
                  <label htmlFor="stock">Stock</label>
                  <input id="stock" type="number" min="0" step="1" inputMode="numeric" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} />
                  <label htmlFor="file">Upload Image</label>
                  <input id="file" type="file" accept="image/*" onChange={prepImage} />
                  <div className="preview" style={{ display: preview ? "block" : "none" }}>
                    <img src={preview || PLACEHOLDER} alt="Selected product preview" />
                  </div>
                  <label htmlFor="desc">Description</label>
                  <textarea id="desc" value={productForm.desc} onChange={(e) => setProductForm({ ...productForm, desc: e.target.value })} />
                  <button className="btn full" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Product"}</button>
                </form>
                <button className="btn full" style={{ background: "#6d2632", color: "white" }} onClick={resetProductForm}>Clear Form</button>
              </div>
              <div className="panel">
                <h3>Current Products</h3>
                <div className="cards" id="cards">
                  {products.length ? products.map((product) => {
                    const category = categories.find((item) => item.id === product.category)?.name || product.category;
                    const image = product.images?.[0]?.url || PLACEHOLDER;
                    return (
                      <article className="card" key={product.id}>
                        <img src={image} alt={esc(product.name)} loading="lazy" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDER; }} />
                        <div className="cardc">
                          <small>{esc(category)} • {esc(product.purity || "")}</small>
                          <h4>{esc(product.name)}</h4>
                          <div className="price">{money(product.price)}{typeof product.oldPrice === "number" && product.oldPrice > (product.price || 0) ? <s className="old">{money(product.oldPrice)}</s> : null}</div>
                          <div className="rowbtns">
                            <button className="small" onClick={() => editProduct(product.id)}>Edit</button>
                            <button className="small danger" onClick={() => removeProduct(product.id)}>Remove</button>
                          </div>
                        </div>
                      </article>
                    );
                  }) : <div className="empty">No products in MongoDB yet. Add your first product using the form.</div>}
                </div>
              </div>
            </div>
          </section>
        )}

        {tab === "banners" && (
          <section className="tabpage on" id="bannersTab">
            <div className="grid">
              <div className="panel">
                <h3>Add Banner</h3>
                <form onSubmit={addBanner}>
                  <label htmlFor="bEyebrow">Eyebrow</label>
                  <input id="bEyebrow" value={bannerForm.bEyebrow} onChange={(e) => setBannerForm({ ...bannerForm, bEyebrow: e.target.value })} autoComplete="off" />
                  <label htmlFor="bTitle">Heading</label>
                  <input id="bTitle" value={bannerForm.bTitle} onChange={(e) => setBannerForm({ ...bannerForm, bTitle: e.target.value })} autoComplete="off" />
                  <label htmlFor="bSubtitle">Subtitle</label>
                  <textarea id="bSubtitle" value={bannerForm.bSubtitle} onChange={(e) => setBannerForm({ ...bannerForm, bSubtitle: e.target.value })} />
                  <label htmlFor="bCta">CTA Text</label>
                  <input id="bCta" value={bannerForm.bCta} onChange={(e) => setBannerForm({ ...bannerForm, bCta: e.target.value })} autoComplete="off" />
                  <label htmlFor="bLink">CTA Link</label>
                  <input id="bLink" value={bannerForm.bLink} onChange={(e) => setBannerForm({ ...bannerForm, bLink: e.target.value })} autoComplete="off" />
                  <label htmlFor="bFile">Upload Image</label>
                  <input id="bFile" type="file" accept="image/*" onChange={prepBannerImage} />
                  <div className="preview" style={{ display: bannerPreview ? "block" : "none" }}>
                    <img src={bannerPreview || PLACEHOLDER} alt="Selected banner preview" />
                  </div>
                  <button className="btn full" type="submit" disabled={saving}>Add Banner</button>
                </form>
              </div>
              <div className="panel">
                <h3>Homepage Banners</h3>
                <div id="bannerList">
                  {banners.length ? banners.map((banner) => (
                    <div className="listitem" key={banner.id}>
                      <b>{esc(banner.title)}</b>
                      <small>{esc(banner.eyebrow)} · {esc(banner.path)}</small>
                      <br />
                      <button className="small danger" onClick={() => removeBanner(banner.id)}>Remove</button>
                    </div>
                  )) : <div className="empty">No homepage banners yet.</div>}
                </div>
              </div>
            </div>
          </section>
        )}

        {tab === "reviews" && (
          <section className="tabpage on" id="reviewsTab">
            <div className="grid">
              <div className="panel">
                <h3>Add Customer Review</h3>
                <form onSubmit={addReview}>
                  <label htmlFor="rName">Name</label>
                  <input id="rName" value={reviewForm.rName} onChange={(e) => setReviewForm({ ...reviewForm, rName: e.target.value })} autoComplete="off" />
                  <label htmlFor="rCity">City</label>
                  <input id="rCity" value={reviewForm.rCity} onChange={(e) => setReviewForm({ ...reviewForm, rCity: e.target.value })} autoComplete="off" required />
                  <label htmlFor="rRating">Rating</label>
                  <select id="rRating" value={reviewForm.rRating} onChange={(e) => setReviewForm({ ...reviewForm, rRating: e.target.value })}>
                    <option>5</option><option>4</option><option>3</option>
                  </select>
                  <label htmlFor="rText">Review</label>
                  <textarea id="rText" value={reviewForm.rText} onChange={(e) => setReviewForm({ ...reviewForm, rText: e.target.value })} />
                  <div className="note">Only add reviews you can verify. Reviews are saved to MongoDB immediately.</div>
                  <button className="btn full" type="submit" disabled={saving}>Add Review</button>
                </form>
              </div>
              <div className="panel">
                <h3>Customer Reviews</h3>
                <div id="reviewList">
                  {reviews.length ? reviews.map((review) => (
                    <div className="listitem" key={review.id}>
                      <b>{esc(review.name)} — {esc(review.city)}</b>
                      <small>{stars(review.rating)}</small>
                      <p>{esc(review.text)}</p>
                      <button className="small danger" onClick={() => removeReview(review.id)}>Remove</button>
                    </div>
                  )) : <div className="empty">No reviews yet.</div>}
                </div>
              </div>
            </div>
          </section>
        )}

        {tab === "leads" && (
          <section className="tabpage on" id="leadsTab">
            <div className="panel">
              <h3>Appointment / Contact Leads</h3>
              <div id="leadList">
                <div className="empty">This catalogue does not store leads. Customer enquiries open WhatsApp directly, so there is no lead database to display.</div>
              </div>
            </div>
          </section>
        )}

        {tab === "settings" && (
          <section className="tabpage on" id="settingsTab">
            <div className="grid">
              <div className="panel">
                <h3>Store Settings</h3>
                <label htmlFor="wa">WhatsApp Number</label>
                <input id="wa" value={config.whatsapp || ""} readOnly />
                <label htmlFor="cloud">Cloudinary Cloud</label>
                <input id="cloud" value={config.cloudName || ""} readOnly />
                <div className="note">The WhatsApp number and Cloudinary delivery settings are public configuration. Razorpay and payment keys are intentionally not part of this catalogue.</div>
              </div>
              <div className="panel">
                <h3>Catalogue Tools</h3>
                <button className="btn full" onClick={() => loadCatalogue().then(() => toast("Catalogue reloaded."))}>Reload from MongoDB</button>
                <button className="btn full" style={{ background: "#6d2632", color: "white" }} onClick={exportData}>Export JSON Backup</button>
                <div className="note">Every change is validated by the server and saved to MongoDB.</div>
              </div>
            </div>
          </section>
        )}
      </main>
      <div className={"toast" + (toastText ? " show" : "")} role="status" aria-live="polite">{toastText}</div>
    </>
  );
}

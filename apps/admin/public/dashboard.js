const API = "https://api.github.com";
const PRODUCTS_DIR = "apps/storefront/src/catalog/products";
const CATEGORIES_PATH = "apps/storefront/src/catalog/categories.json";
const COLLECTIONS_PATH = "apps/storefront/src/catalog/collections.json";
const HOMEPAGE_PATH = "apps/storefront/src/catalog/homepage.json";
const DEFAULT_CATEGORY_NAMES = [
  "Rings",
  "Earrings",
  "Necklaces",
  "Bracelets",
  "Pendants",
  "Bangles",
  "Mangalsutra",
];
const PLACEHOLDER =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="98" height="128"><rect width="98" height="128" fill="#2b2115"/><text x="49" y="70" text-anchor="middle" font-family="Georgia" font-size="11" fill="#cba55d">AURELIA</text></svg>',
  );

const state = {
  config: null,
  token: null,
  demo: null,
  view: "git",
  demoEditable: false,
  git: emptyCatalog(),
  shas: {},
  popup: null,
  popupTimer: null,
};

const $ = (id) => document.getElementById(id);
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (m) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[m],
  );
const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
const today = () => new Date().toISOString().slice(0, 10);
const stars = (n) => "★".repeat(Math.max(1, Math.min(5, Number(n) || 5)));

function emptyCatalog() {
  return {
    products: [],
    categories: [],
    collections: [],
    homepage: {
      banners: [],
      editorial: {
        title: "Made to be remembered.",
        description:
          "Discover jewellery, save your favourites and talk to us about the details.",
        image: null,
      },
      reviews: [],
    },
  };
}

function toast(message, ms = 2400) {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(window.__aureliaToast);
  window.__aureliaToast = setTimeout(() => el.classList.remove("show"), ms);
}

function setStatus(text) {
  const el = $("syncStatus");
  if (el) el.textContent = text;
}

function canEdit() {
  return Boolean(
    state.token && !(state.view === "demo" && !state.demoEditable),
  );
}

function activeCatalog() {
  if (state.view === "demo" && state.demo) return state.demo;
  return state.git;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function uniqueId(base, used) {
  let id = slugify(base) || "item";
  if (!used.has(id)) return id;
  let index = 2;
  while (used.has(id + "-" + index)) index++;
  return id + "-" + index;
}

function nextSku() {
  const used = new Set(state.git.products.map((p) => String(p.sku)));
  let sku;
  do {
    sku = "AUR-" + Date.now().toString(36).toUpperCase();
  } while (used.has(sku));
  return sku;
}

function b64Encode(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function b64Decode(value) {
  const binary = atob(String(value).replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

async function ghFetch(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + state.token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    },
  });
  if (response.status === 401 || response.status === 403) {
    const data = await response.json().catch(() => ({}));
    const error = Error(data.message || "GitHub access was denied.");
    error.githubAuth = true;
    throw error;
  }
  if (response.status === 404) return null;
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw Error(data.message || "GitHub request failed (" + response.status + ").");
  }
  return response.json();
}

async function getFile(path) {
  const data = await ghFetch(
    `/repos/${state.config.repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(state.config.branch)}`,
  );
  if (!data || Array.isArray(data)) return null;
  state.shas[path] = data.sha;
  if (data.encoding !== "base64") throw Error(path + ": unsupported encoding");
  return JSON.parse(b64Decode(data.content));
}

async function putFile(path, value, message) {
  const data = await ghFetch(
    `/repos/${state.config.repo}/contents/${encodePath(path)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        branch: state.config.branch,
        content: b64Encode(JSON.stringify(value, null, 2) + "\n"),
        ...(state.shas[path] ? { sha: state.shas[path] } : {}),
      }),
    },
  );
  if (data?.content?.sha) state.shas[path] = data.content.sha;
  return data;
}

async function deleteFile(path, message) {
  const sha = state.shas[path];
  if (!sha) throw Error("Missing GitHub file revision for " + path);
  await ghFetch(`/repos/${state.config.repo}/contents/${encodePath(path)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, branch: state.config.branch, sha }),
  });
  delete state.shas[path];
}

async function loadGit() {
  if (!state.token) {
    state.view = "demo";
    state.demoEditable = false;
    syncCategoryOptions();
    render();
    setStatus("Connect GitHub to edit");
    return;
  }
  setStatus("Loading GitHub catalogue…");
  if ($("saveProductBtn")) $("saveProductBtn").disabled = true;
  try {
    const tree = await ghFetch(
      `/repos/${state.config.repo}/git/trees/${encodeURIComponent(state.config.branch)}?recursive=1`,
    );
    const paths = (tree?.tree || [])
      .filter(
        (entry) =>
          entry.type === "blob" &&
          entry.path.startsWith(PRODUCTS_DIR + "/") &&
          entry.path.endsWith(".json") &&
          !entry.path.slice(PRODUCTS_DIR.length + 1).includes("/"),
      )
      .map((entry) => entry.path)
      .sort();

    const [categoriesFile, collectionsFile, homepageFile] = await Promise.all([
      getFile(CATEGORIES_PATH),
      getFile(COLLECTIONS_PATH),
      getFile(HOMEPAGE_PATH),
    ]);
    const products = [];
    for (const path of paths) {
      const product = await getFile(path);
      if (product) products.push(product);
    }
    const homepage = {
      ...(homepageFile || emptyCatalog().homepage),
      reviews: homepageFile?.reviews || [],
    };
    state.git = {
      products,
      categories: categoriesFile?.entries || [],
      collections: collectionsFile?.entries || [],
      homepage,
    };
    const empty =
      !products.length &&
      !state.git.categories.length &&
      !state.git.collections.length &&
      !homepage.banners.length;
    if (empty && state.demo) {
      state.view = "demo";
      state.demoEditable = true;
      setStatus("Git is empty · demo preview");
    } else {
      state.view = "git";
      state.demoEditable = false;
      setStatus("GitHub connected · " + state.config.branch);
    }
    syncCategoryOptions();
    render();
    $("connectInline").style.display = "none";
  } catch (error) {
    if (error.githubAuth) {
      state.token = null;
      state.view = "demo";
      state.demoEditable = false;
      $("connectInline").style.display = "";
      setStatus("GitHub session expired · reconnect");
      toast("GitHub session expired. Connect again.", 4200);
    } else {
      setStatus("GitHub load failed");
      toast(error.message, 5000);
    }
    syncCategoryOptions();
    render();
  } finally {
    if ($("saveProductBtn")) $("saveProductBtn").disabled = !canEdit();
  }
}

async function validateCandidate(catalogue) {
  const response = await fetch("/api/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(catalogue),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Error(
      data.errors?.[0] || data.error || "Catalogue validation failed.",
    );
  }
  return data;
}

function connectGitHub() {
  if (state.popup && !state.popup.closed) {
    state.popup.focus();
    return;
  }
  const url =
    "/auth?provider=github&site_id=" +
    encodeURIComponent(location.hostname);
  const popup = window.open(
    url,
    "aurelia-github-oauth",
    "width=620,height=760,menubar=no,toolbar=no",
  );
  if (!popup) return toast("Allow popups to connect GitHub.", 4000);
  state.popup = popup;
  clearInterval(state.popupTimer);
  state.popupTimer = setInterval(() => {
    if (!state.popup || state.popup.closed) {
      clearInterval(state.popupTimer);
      if (!state.token) toast("GitHub connection was not completed.");
      return;
    }
    try {
      state.popup.postMessage("authorizing:github", location.origin);
    } catch {}
  }, 350);
  setStatus("Waiting for GitHub…");
}

window.addEventListener("message", (event) => {
  if (event.origin !== location.origin) return;
  const raw = typeof event.data === "string" ? event.data : "";
  if (raw.startsWith("authorization:github:success:")) {
    let payload;
    try {
      payload = JSON.parse(raw.slice("authorization:github:success:".length));
    } catch {
      return toast("GitHub returned an unreadable response.", 4000);
    }
    if (payload.provider !== "github" || !payload.token) return;
    state.token = payload.token;
    clearInterval(state.popupTimer);
    try {
      state.popup?.close();
    } catch {}
    state.popup = null;
    toast("GitHub connected. Loading catalogue…");
    loadGit();
  } else if (raw.startsWith("authorization:github:error:")) {
    clearInterval(state.popupTimer);
    setStatus("GitHub connection failed");
    toast("GitHub connection failed. Try again.", 5000);
  }
});

async function boot() {
  try {
    const response = await fetch("/api/config");
    const type = response.headers.get("content-type") || "";
    if (!response.ok || !type.includes("application/json")) {
      location.href = "/login";
      return;
    }
    state.config = await response.json();
    $("wa").value = state.config.whatsapp || "";
  } catch {
    location.href = "/login";
    return;
  }
  try {
    const demo = await fetch("/demo-catalog.json");
    if (demo.ok) state.demo = await demo.json();
  } catch {}
  state.view = state.demo ? "demo" : "git";
  state.demoEditable = false;
  syncCategoryOptions();
  render();
  $("connectInline").style.display = "";
  setStatus("Connect GitHub to edit");
}

function tab(key, button) {
  document
    .querySelectorAll(".tab")
    .forEach((item) => item.classList.remove("on"));
  button?.classList.add("on");
  document
    .querySelectorAll(".tabpage")
    .forEach((item) => item.classList.remove("on"));
  $(key + "Tab")?.classList.add("on");
  render();
}

function syncCategoryOptions() {
  const select = $("cat");
  if (!select) return;
  const source =
    state.git.categories.length > 0
      ? state.git.categories
      : state.demo?.categories || [];
  const current = select.value;
  const entries = source.length
    ? source
    : DEFAULT_CATEGORY_NAMES.map((name) => ({
        id: slugify(name),
        name,
      }));
  select.innerHTML = entries
    .map(
      (category) =>
        `<option value="${esc(category.id)}">${esc(category.name)}</option>`,
    )
    .join("");
  if ([...select.options].some((option) => option.value === current))
    select.value = current;
}

function prepImage(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = async () => {
      try {
        const scale = Math.min(1, 980 / image.width, 1100 / image.height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        $("previewImg").src = dataUrl;
        $("preview").style.display = "block";
        if (state.config.uploadPreset && state.config.cloudName) {
          setStatus("Uploading image to Cloudinary…");
          const blob = await (await fetch(dataUrl)).blob();
          const form = new FormData();
          form.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
          form.append("upload_preset", state.config.uploadPreset);
          const response = await fetch(
            "https://api.cloudinary.com/v1_1/" +
              encodeURIComponent(state.config.cloudName) +
              "/image/upload",
            { method: "POST", body: form },
          );
          const data = await response.json();
          if (!response.ok) throw Error(data.error?.message || "Upload failed");
          $("imageUrl").value = data.secure_url;
          toast("Image uploaded to Cloudinary.");
          setStatus(state.token ? "GitHub connected · " + state.config.branch : "Connect GitHub to edit");
        } else {
          toast(
            "Preview only. Paste a Cloudinary URL or set CLOUDINARY_UPLOAD_PRESET.",
            5000,
          );
        }
      } catch (error) {
        toast(error.message, 5000);
        setStatus("Image upload failed");
      }
    };
    image.onerror = () => toast("That file is not a readable image.", 4000);
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function resetProductForm() {
  $("editId").value = "";
  $("name").value = "";
  $("price").value = "";
  $("oldPrice").value = "";
  $("badge").value = "";
  $("collection").value = "";
  $("stock").value = "10";
  $("imageUrl").value = "";
  $("desc").value = "";
  $("file").value = "";
  $("preview").style.display = "none";
  $("previewImg").removeAttribute("src");
  $("productFormTitle").textContent = "Add Product";
  $("metal").value = "Yellow Gold";
  $("purity").value = "14KT";
  syncCategoryOptions();
}

function editProduct(id) {
  if (!canEdit()) return toast("Demo preview is read-only.");
  const product = state.git.products.find((item) => item.id === String(id));
  if (!product) return;
  $("editId").value = product.id;
  $("name").value = product.name || "";
  syncCategoryOptions();
  if (![...$("cat").options].some((option) => option.value === product.category)) {
    $("cat").insertAdjacentHTML(
      "beforeend",
      `<option value="${esc(product.category)}">${esc(product.category)}</option>`,
    );
  }
  $("cat").value = product.category || "";
  $("price").value = product.price ?? "";
  $("oldPrice").value = product.oldPrice ?? "";
  $("metal").value = product.material || "Yellow Gold";
  $("purity").value = product.purity || "14KT";
  $("badge").value = product.badge || "";
  $("collection").value =
    state.git.collections.find((c) => c.id === product.collections?.[0])?.name ||
    product.collections?.[0] ||
    "";
  $("stock").value = product.stock ?? "";
  $("imageUrl").value = product.images?.[0]?.url || "";
  $("desc").value = product.description || "";
  if (product.images?.[0]?.url) {
    $("previewImg").src = product.images[0].url;
    $("preview").style.display = "block";
  }
  $("productFormTitle").textContent = "Edit Product";
  toast("Editing " + product.name);
  window.scrollTo({ top: 260, behavior: "smooth" });
}

function categoryForSave(categoryId, image) {
  let category = state.git.categories.find((item) => item.id === categoryId);
  if (category) return { category, created: false };
  const selected =
    $("cat").selectedOptions?.[0]?.textContent?.trim() ||
    categoryId;
  category = {
    id: categoryId,
    name: selected,
    slug: categoryId,
    description: "",
    image: image ? { url: image, alt: selected } : null,
    published: true,
  };
  state.git.categories.push(category);
  return { category, created: true };
}

function collectionForSave(name, image) {
  if (!name) return { collection: null, created: false };
  const id = slugify(name);
  let collection = state.git.collections.find(
    (item) => item.id === id || item.name.toLowerCase() === name.toLowerCase(),
  );
  if (collection) return { collection, created: false };
  collection = {
    id,
    name,
    slug: id,
    description: "",
    image: image ? { url: image, alt: name } : null,
    published: true,
  };
  state.git.collections.push(collection);
  return { collection, created: true };
}

async function saveProduct() {
  if (!canEdit()) return toast("Demo preview is read-only. Reload from GitHub to edit.");
  if (!state.token) return connectGitHub();
  const existingId = $("editId").value;
  const existing = existingId
    ? state.git.products.find((item) => item.id === existingId)
    : null;
  const name = $("name").value.trim();
  const price = Number($("price").value);
  const description = $("desc").value.trim();
  const imageUrl = $("imageUrl").value.trim() || existing?.images?.[0]?.url || "";
  const categoryId = $("cat").value;
  if (!name) return toast("Enter product name");
  if (!Number.isFinite(price) || price <= 0) return toast("Enter a valid price");
  if (!description) return toast("Enter a product description");
  if (!imageUrl) return toast("Add a Cloudinary image URL");
  if (!/^https:\/\/res\.cloudinary\.com\//.test(imageUrl))
    return toast("Use a secure Cloudinary image/upload URL", 5000);

  const collectionName = $("collection").value.trim();
  const categoryResult = categoryForSave(categoryId, imageUrl);
  const collectionResult = collectionForSave(collectionName, imageUrl);
  const ids = new Set(
    state.git.products
      .filter((item) => item.id !== existing?.id)
      .map((item) => item.id),
  );
  const id = existing?.id || uniqueId(name, ids);
  const badge = $("badge").value.trim() || null;
  const oldPrice = Number($("oldPrice").value);
  const stockValue = $("stock").value.trim();
  const stockNumber = Number(stockValue);
  const product = {
    id,
    name,
    slug: existing?.slug || id,
    sku: existing?.sku || nextSku(),
    description,
    category: categoryId,
    collections: collectionResult.collection ? [collectionResult.collection.id] : [],
    images: imageUrl ? [{ url: imageUrl, alt: name }] : [],
    material: $("metal").value || null,
    plating: existing?.plating ?? null,
    purity: $("purity").value || null,
    gemstones: existing?.gemstones ?? [],
    variants: existing?.variants ?? [],
    price,
    oldPrice: Number.isFinite(oldPrice) && oldPrice > 0 ? oldPrice : null,
    stock:
      stockValue === "" || !Number.isFinite(stockNumber)
        ? null
        : Math.max(0, Math.floor(stockNumber)),
    badge,
    published: true,
    featured:
      Boolean(existing?.featured) ||
      /featured|bestseller|signature|icon|premium|most loved|collection/i.test(
        badge || "",
      ),
    trending: Boolean(existing?.trending) || /trending/i.test(badge || ""),
    newArrival: Boolean(existing?.newArrival) || /new/i.test(badge || ""),
    createdAt: existing?.createdAt || today(),
    seo: existing?.seo ?? { title: null, description: null },
  };

  const products = existing
    ? state.git.products.map((item) => (item.id === existing.id ? product : item))
    : [...state.git.products, product];
  const candidate = {
    products,
    categories: state.git.categories,
    collections: state.git.collections,
    homepage: state.git.homepage,
  };
  try {
    setStatus("Validating catalogue…");
    await validateCandidate(candidate);
    const message = (existing ? "Update product: " : "Add product: ") + product.name;
    if (categoryResult.created)
      await putFile(
        CATEGORIES_PATH,
        { entries: state.git.categories },
        message + " (category)",
      );
    if (collectionResult.created)
      await putFile(
        COLLECTIONS_PATH,
        { entries: state.git.collections },
        message + " (collection)",
      );
    await putFile(PRODUCTS_DIR + "/" + id + ".json", product, message);
    toast("Product saved to GitHub. Storefront updates after deploy.", 5000);
    resetProductForm();
    await loadGit();
  } catch (error) {
    state.git.categories = state.git.categories.filter(
      (item) => !categoryResult.created || item.id !== categoryResult.category.id,
    );
    state.git.collections = state.git.collections.filter(
      (item) => !collectionResult.created || item.id !== collectionResult.collection.id,
    );
    setStatus("Product save failed");
    toast(error.message, 6000);
  }
}

async function removeProduct(id) {
  if (!canEdit()) return toast("Demo preview is read-only.");
  const product = state.git.products.find((item) => item.id === String(id));
  if (!product) return;
  if (!confirm("Remove this product from GitHub?")) return;
  try {
    await deleteFile(PRODUCTS_DIR + "/" + product.id + ".json", "Remove product: " + product.name);
    toast("Product removed from GitHub.");
    await loadGit();
  } catch (error) {
    setStatus("Remove failed");
    toast(error.message, 6000);
  }
}

async function saveHomepage(message) {
  const candidate = {
    products: state.git.products,
    categories: state.git.categories,
    collections: state.git.collections,
    homepage: state.git.homepage,
  };
  await validateCandidate(candidate);
  await putFile(HOMEPAGE_PATH, state.git.homepage, message);
}

async function addBanner() {
  if (!canEdit()) return toast("Demo preview is read-only.");
  const title = $("bTitle").value.trim();
  const image = $("bImage").value.trim();
  const link = $("bLink").value.trim() || "#shop";
  const path =
    link === "#shop"
      ? "/shop/"
      : link === "#collections"
        ? "/collections/"
        : link;
  if (!title || !image) return toast("Banner heading and image URL required");
  if (!/^https:\/\/res\.cloudinary\.com\//.test(image))
    return toast("Use a secure Cloudinary image/upload URL", 5000);
  if (!/^\/(?:shop\/|collections\/|categories\/)/.test(path))
    return toast("CTA link must be #shop, #collections or a /shop/ or /collections/ path");
  const ids = new Set(state.git.homepage.banners.map((item) => item.id));
  const id = uniqueId("banner-" + title, ids);
  state.git.homepage.banners.push({
    id,
    title,
    eyebrow: $("bEyebrow").value.trim() || "AURELIA",
    subtitle: $("bSubtitle").value.trim() || title,
    image: { url: image, alt: title },
    cta: $("bCta").value.trim() || "Explore",
    path,
    published: true,
  });
  try {
    setStatus("Validating banner…");
    await saveHomepage("Add banner: " + title);
    toast("Banner saved to GitHub. Storefront updates after deploy.", 5000);
    $("bEyebrow").value = "";
    $("bTitle").value = "";
    $("bSubtitle").value = "";
    $("bImage").value = "";
    await loadGit();
  } catch (error) {
    state.git.homepage.banners = state.git.homepage.banners.filter((item) => item.id !== id);
    setStatus("Banner save failed");
    toast(error.message, 6000);
  }
}

async function removeBanner(id) {
  if (!canEdit()) return toast("Demo preview is read-only.");
  if (!confirm("Remove this banner from GitHub?")) return;
  const previous = state.git.homepage.banners;
  state.git.homepage.banners = previous.filter((item) => item.id !== String(id));
  try {
    await saveHomepage("Remove banner");
    toast("Banner removed.");
    await loadGit();
  } catch (error) {
    state.git.homepage.banners = previous;
    toast(error.message, 6000);
  }
}

async function addReview() {
  if (!canEdit()) return toast("Demo preview is read-only.");
  const name = $("rName").value.trim();
  const text = $("rText").value.trim();
  if (!name || !text) return toast("Name and review required");
  const ids = new Set(state.git.homepage.reviews.map((item) => item.id));
  const id = uniqueId("review-" + name, ids);
  state.git.homepage.reviews.unshift({
    id,
    name,
    city: $("rCity").value.trim() || "",
    text,
    rating: Number($("rRating").value) || 5,
  });
  try {
    setStatus("Validating review…");
    await saveHomepage("Add review: " + name);
    toast("Review saved to GitHub. Storefront updates after deploy.", 5000);
    $("rName").value = "";
    $("rCity").value = "";
    $("rText").value = "";
    await loadGit();
  } catch (error) {
    state.git.homepage.reviews = state.git.homepage.reviews.filter((item) => item.id !== id);
    setStatus("Review save failed");
    toast(error.message, 6000);
  }
}

async function removeReview(id) {
  if (!canEdit()) return toast("Demo preview is read-only.");
  if (!confirm("Remove this review from GitHub?")) return;
  const previous = state.git.homepage.reviews;
  state.git.homepage.reviews = previous.filter((item) => item.id !== String(id));
  try {
    await saveHomepage("Remove review");
    toast("Review removed.");
    await loadGit();
  } catch (error) {
    state.git.homepage.reviews = previous;
    toast(error.message, 6000);
  }
}

function render() {
  const view = activeCatalog();
  const products = view.products || [];
  const reviews = view.homepage?.reviews || [];
  const banners = view.homepage?.banners || [];
  const categories = view.categories || [];
  $("statProducts").textContent = products.length;
  $("statValue").textContent = money(
    products.reduce((sum, product) => sum + Number(product.price || 0), 0),
  );
  $("statLeads").textContent = "0";
  $("statReviews").textContent = reviews.length;
  $("connectInline").style.display = state.token ? "none" : "";
  $("saveProductBtn").disabled = !canEdit();

  $("cards").innerHTML = products.length
    ? products
        .map((product) => {
          const category =
            categories.find((item) => item.id === product.category)?.name ||
            product.category;
          const image = product.images?.[0]?.url || PLACEHOLDER;
          return `<article class="card"><img src="${esc(image)}" alt="${esc(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER}'"><div class="cardc"><small>${esc(category)} • ${esc(product.purity || "")}</small><h4>${esc(product.name)}</h4><div class="price">${money(product.price)}${typeof product.oldPrice === "number" && product.oldPrice > (product.price || 0) ? `<s class="old">${money(product.oldPrice)}</s>` : ""}</div><div class="rowbtns"><button class="small" onclick="editProduct('${esc(product.id)}')">Edit</button><button class="small danger" onclick="removeProduct('${esc(product.id)}')">Remove</button></div></div></article>`;
        })
        .join("")
    : '<div class="empty">No products in the Git catalogue yet. Add your first product using the form.</div>';

  $("bannerList").innerHTML = banners.length
    ? banners
        .map(
          (banner) =>
            `<div class="listitem"><b>${esc(banner.title)}</b><small>${esc(banner.eyebrow)} · ${esc(banner.path)}</small><br><button class="small danger" onclick="removeBanner('${esc(banner.id)}')">Remove</button></div>`,
        )
        .join("")
    : '<div class="empty">No homepage banners yet.</div>';

  $("reviewList").innerHTML = reviews.length
    ? reviews
        .map(
          (review) =>
            `<div class="listitem"><b>${esc(review.name)} — ${esc(review.city)}</b><small>${stars(review.rating)}</small><p>${esc(review.text)}</p><button class="small danger" onclick="removeReview('${esc(review.id)}')">Remove</button></div>`,
        )
        .join("")
    : '<div class="empty">No reviews yet.</div>';

  $("leadList").innerHTML =
    '<div class="empty">This catalogue does not store leads. Customer enquiries open WhatsApp directly, so there is no lead database to display.</div>';

  if (!state.token) setStatus("Connect GitHub to edit");
  else if (state.view === "demo")
    setStatus(
      state.demoEditable ? "Git is empty · demo preview" : "Demo preview · read only",
    );
  else setStatus("GitHub connected · " + state.config.branch);
}

async function loadDemo() {
  if (!state.demo) {
    try {
      const response = await fetch("/demo-catalog.json");
      if (response.ok) state.demo = await response.json();
    } catch {}
  }
  if (!state.demo) return toast("Demo catalogue is unavailable.", 4000);
  state.view = "demo";
  state.demoEditable = false;
  render();
  toast("Demo preview is read-only. Reload from GitHub to edit.", 4200);
}

function reloadGit() {
  if (!state.token) return connectGitHub();
  loadGit();
}

function syncStore() {
  if (!state.token) return connectGitHub();
  openStore();
}

function openStore() {
  if (!state.config?.siteUrl) return toast("Storefront URL is not configured.", 4000);
  window.open(state.config.siteUrl, "_blank", "noopener");
}

function logout() {
  location.href = "/logout";
}

function exportData() {
  const view = state.view === "demo" ? state.git : activeCatalog();
  const blob = new Blob([JSON.stringify(view, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "aurelia-catalogue-backup.json";
  link.click();
  URL.revokeObjectURL(link.href);
}

Object.assign(window, {
  syncStore,
  openStore,
  logout,
  tab,
  prepImage,
  saveProduct,
  resetProductForm,
  editProduct,
  removeProduct,
  addBanner,
  removeBanner,
  addReview,
  removeReview,
  loadDemo,
  reloadGit,
  exportData,
  connectGitHub,
});

boot();

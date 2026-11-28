import React, { useEffect, useRef, useState } from "react";
import LoadingScreen from "../components/auth/LoadingScreen.jsx";
import LoginScreen from "../components/auth/LoginScreen.jsx";
import AdminHeader from "../components/layout/AdminHeader.jsx";
import Hero from "../components/layout/Hero.jsx";
import StatusStats from "../components/layout/StatusStats.jsx";
import TabNav from "../components/layout/TabNav.jsx";
import Toast from "../components/layout/Toast.jsx";
import BannersTab from "../features/banners/BannersTab.jsx";
import LeadsTab from "../features/leads/LeadsTab.jsx";
import ProductsTab from "../features/products/ProductsTab.jsx";
import ReviewsTab from "../features/reviews/ReviewsTab.jsx";
import SettingsTab from "../features/settings/SettingsTab.jsx";
import { useBanners } from "../hooks/useBanners.js";
import { useCatalogue } from "../hooks/useCatalogue.js";
import { useCloudinaryUpload } from "../hooks/useCloudinaryUpload.js";
import { useProducts } from "../hooks/useProducts.js";
import { useReviews } from "../hooks/useReviews.js";
import { useSession } from "../hooks/useSession.js";
import { useToast } from "../hooks/useToast.js";
import { ENDPOINTS, fetchJson } from "../lib/api.js";
import { emptyBannerForm, emptyCatalog, emptyProductForm, emptyReviewForm } from "./constants.js";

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

  const toast = useToast(setToastText, toastTimer);
  const { loadCatalogue, mutateCatalogue, saveHomepage } = useCatalogue({
    catalog,
    setCatalog,
    setConfig,
    setProductForm,
    setStatus,
    setSaving,
    toast,
  });
  const { login, logout } = useSession({
    password,
    setPassword,
    setSession,
    setCatalog,
    setStatus,
    toast,
    loadCatalogue,
  });
  const uploadImage = useCloudinaryUpload({ config, setStatus });
  const { resetProductForm, editProduct, saveProduct, removeProduct } = useProducts({
    catalog,
    productForm,
    setProductForm,
    setPreview,
    setTab,
    toast,
    mutateCatalogue,
  });
  const { addBanner, removeBanner } = useBanners({
    catalog,
    bannerForm,
    setBannerForm,
    setBannerPreview,
    toast,
    saveHomepage,
  });
  const { addReview, removeReview } = useReviews({
    catalog,
    reviewForm,
    setReviewForm,
    toast,
    saveHomepage,
  });

  useEffect(() => {
    fetchJson(ENDPOINTS.session)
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
    return <LoadingScreen status={status} />;

  if (!session)
    return (
      <LoginScreen
        status={status}
        password={password}
        setPassword={setPassword}
        login={login}
      />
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
      <AdminHeader onOpenStore={openStore} onLogout={logout} />
      <main>
        <Hero status={status} />
        <div className="note" id="adminNote">
          <b>MongoDB-backed admin:</b> Add, edit and remove products, banners and reviews here. Saves are validated by the server and stored in MongoDB.
        </div>
        <StatusStats products={products} reviews={reviews} />
        <TabNav tab={tab} setTab={setTab} />

        {tab === "products" && (
          <ProductsTab
            products={products}
            categories={categories}
            productForm={productForm}
            categoryOptions={categoryOptions}
            preview={preview}
            saving={saving}
            setProductForm={setProductForm}
            saveProduct={saveProduct}
            prepImage={prepImage}
            resetProductForm={resetProductForm}
            editProduct={editProduct}
            removeProduct={removeProduct}
          />
        )}

        {tab === "banners" && (
          <BannersTab
            banners={banners}
            bannerForm={bannerForm}
            bannerPreview={bannerPreview}
            saving={saving}
            setBannerForm={setBannerForm}
            addBanner={addBanner}
            prepBannerImage={prepBannerImage}
            removeBanner={removeBanner}
          />
        )}

        {tab === "reviews" && (
          <ReviewsTab
            reviews={reviews}
            reviewForm={reviewForm}
            saving={saving}
            setReviewForm={setReviewForm}
            addReview={addReview}
            removeReview={removeReview}
          />
        )}

        {tab === "leads" && <LeadsTab />}

        {tab === "settings" && (
          <SettingsTab
            config={config}
            onReload={() => loadCatalogue().then(() => toast("Catalogue reloaded."))}
            onExport={exportData}
          />
        )}
      </main>
      <Toast toastText={toastText} />
    </>
  );
}

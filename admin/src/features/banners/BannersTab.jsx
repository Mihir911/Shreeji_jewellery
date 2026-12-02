import BannerForm from "./BannerForm.jsx";
import BannerItem from "./BannerItem.jsx";

export default function BannersTab({
  banners,
  bannerForm,
  bannerPreview,
  saving,
  setBannerForm,
  addBanner,
  prepBannerImage,
  toggleBanner,
  removeBanner,
}) {
  return (
    <section className="tabpage on" id="bannersTab">
      <div className="grid">
        <BannerForm
          form={bannerForm}
          preview={bannerPreview}
          saving={saving}
          setForm={setBannerForm}
          onSave={addBanner}
          onUpload={prepBannerImage}
        />
        <div className="panel">
          <h3>Homepage Banners</h3>
          <div id="bannerList">
            {banners.length ? banners.map((banner) => (
              <BannerItem key={banner.id} banner={banner} onToggle={toggleBanner} onRemove={removeBanner} />
            )) : <div className="empty">No homepage banners yet.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

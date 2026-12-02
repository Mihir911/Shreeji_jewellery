import { emptyBannerForm } from "../app/constants.js";
import { bannerDraft, bannerInput } from "../features/banners/bannerModel.js";

export function useBanners({ catalog, bannerForm, setBannerForm, setBannerPreview, toast, saveHomepage }) {
  async function addBanner(event) {
    event.preventDefault();
    const input = bannerInput(bannerForm);
    if (!input.title || !input.image) return toast("Banner heading and image required");
    if (!/^https:\/\/res\.cloudinary\.com\//.test(input.image))
      return toast("Use a secure Cloudinary image/upload URL", 5000);
    if (!/^\/(?:shop\/|collections\/|categories\/)[a-z0-9/-]*$/.test(input.path))
      return toast("CTA link must be #shop, #collections or a valid catalogue path");

    const banner = bannerDraft(input, catalog);
    const saved = await saveHomepage(
      (homepage) => {
        homepage.banners.push(banner);
      },
      "Added banner: " + input.title,
    );
    if (saved) {
      setBannerForm(emptyBannerForm);
      setBannerPreview("");
    }
  }

  async function toggleBanner(id) {
    const banner = catalog.homepage.banners.find((item) => item.id === id);
    if (!banner) return;
    await saveHomepage(
      (homepage) => {
        const target = homepage.banners.find((item) => item.id === id);
        if (target) target.published = !target.published;
      },
      `${banner.published ? "Hidden" : "Published"} banner: ${banner.title}`,
    );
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

  return { addBanner, toggleBanner, removeBanner };
}

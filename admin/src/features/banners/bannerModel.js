import { uniqueId } from "../../lib/ids.js";

export function bannerInput(form) {
  const title = form.bTitle.trim();
  const image = form.bImage.trim();
  const link = form.bLink.trim() || "#shop";
  const path =
    link === "#shop"
      ? "/shop/"
      : link === "#collections"
        ? "/collections/"
        : link;
  return {
    title,
    image,
    path,
    eyebrow: form.bEyebrow.trim() || "SHREEJI JEWELLERS",
    subtitle: form.bSubtitle.trim() || title,
    cta: form.bCta.trim() || "Explore",
    published: Boolean(form.bPublished),
  };
}

export function bannerDraft(input, catalog) {
  const used = new Set(catalog.homepage.banners.map((item) => item.id));
  const id = uniqueId("banner-" + input.title, used);
  return {
    id,
    title: input.title,
    eyebrow: input.eyebrow,
    subtitle: input.subtitle,
    image: { url: input.image, alt: input.title },
    cta: input.cta,
    path: input.path,
    published: input.published,
  };
}

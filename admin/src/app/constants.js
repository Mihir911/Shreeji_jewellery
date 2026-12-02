export const BASE = import.meta.env.BASE_URL || "/";
export const brand = (file) => `${BASE}brand/${file}`;

export const emptyCatalog = {
  products: [],
  categories: [],
  collections: [],
  revision: 0,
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

export const emptyProductForm = {
  editId: "",
  name: "",
  cat: "",
  price: "",
  priceOnEnquiry: false,
  oldPrice: "",
  metal: "",
  weight: "",
  purity: "",
  badge: "",
  collections: [],
  stock: "10",
  images: [],
  published: true,
  featured: false,
  trending: false,
  newArrival: false,
  desc: "",
};

export const emptyBannerForm = {
  bEyebrow: "",
  bTitle: "",
  bSubtitle: "",
  bCta: "Explore",
  bLink: "#shop",
  bImage: "",
  bPublished: true,
};

export const emptyReviewForm = { rName: "", rCity: "", rRating: "5", rText: "" };

export const PLACEHOLDER =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="98" height="128"><rect width="98" height="128" fill="#2b2115"/><text x="49" y="70" text-anchor="middle" font-family="Georgia" font-size="11" fill="#cba55d">SHREEJI</text></svg>',
  );

export const TABS = [
  ["products", "Products"],
  ["categories", "Categories"],
  ["collections", "Collections"],
  ["banners", "Banners"],
  ["reviews", "Reviews"],
  ["leads", "Leads"],
  ["settings", "Settings"],
];

export const CLEAR_STYLE = { background: "#6d2632", color: "white" };
export const HERO_LABEL_STYLE = {
  textTransform: "uppercase",
  letterSpacing: "1.3px",
  fontSize: "10px",
};
